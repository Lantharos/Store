import { MAX_VIDEO_EDGE, MAX_VIDEO_SECONDS, MIN_VIDEO_EDGE } from "../config/listing-toml.ts"

export interface Video {
  type: "video/webm"
  extension: "webm"
  width: number
  height: number
  seconds: number
}

const EBML = 0x1a45dfa3
const DOC_TYPE = 0x4282
const SEGMENT = 0x18538067
const INFO = 0x1549a966
const TIMESTAMP_SCALE = 0x2ad7b1
const DURATION = 0x4489
const TRACKS = 0x1654ae6b
const TRACK = 0xae
const CODEC = 0x86
const PICTURE = 0xe0
const WIDTH = 0xb0
const HEIGHT = 0xba
const CLUSTER = 0x1f43b675

const CODECS = new Set(["V_VP8", "V_VP9", "V_AV1"])
const PARENTS = new Set([EBML, SEGMENT, INFO, TRACKS, TRACK, PICTURE])
const NANOSECONDS = 1_000_000_000

function* elements(view: DataView, start: number, end: number): Generator<[id: number, data: DataView]> {
  let at = start
  const number = (keepsMarker: boolean) => {
    const first = at < end ? view.getUint8(at) : 0
    const length = Math.clz32(first) - 23
    if (!first || at + length > end) return null
    let value = keepsMarker ? first : first & (0xff >> length)
    let unknown = value === 0xff >> length
    for (let index = 1; index < length; index++) {
      const byte = view.getUint8(at + index)
      unknown &&= byte === 0xff
      value = value * 256 + byte
    }
    at += length
    return { value, unknown }
  }
  while (at < end) {
    const id = number(true)?.value
    const size = number(false)
    if (id === undefined || !size || id === CLUSTER) return
    const stop = size.unknown ? end : Math.min(at + size.value, end)
    yield [id, new DataView(view.buffer, view.byteOffset + at, stop - at)]
    if (PARENTS.has(id)) yield* elements(view, at, stop)
    at = stop
  }
}

const text = (data: DataView) =>
  new TextDecoder().decode(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)).replace(/\0+$/, "")

function whole(data: DataView) {
  let value = 0
  for (let index = 0; index < data.byteLength; index++) value = value * 256 + data.getUint8(index)
  return value
}

const real = (data: DataView) =>
  data.byteLength === 8 ? data.getFloat64(0) : data.byteLength === 4 ? data.getFloat32(0) : 0

/** Reads what a WebM says about itself before its first frame. */
export function sniffVideo(bytes: Uint8Array): Video | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 4 || view.getUint32(0) !== EBML) return null
  const codecs: string[] = []
  let [webm, width, height, duration, scale] = [false, 0, 0, 0, 1_000_000]
  for (const [id, data] of elements(view, 0, bytes.length)) {
    if (id === DOC_TYPE) webm = text(data) === "webm"
    else if (id === CODEC) codecs.push(text(data))
    else if (id === WIDTH) width = whole(data)
    else if (id === HEIGHT) height = whole(data)
    else if (id === DURATION) duration = real(data)
    else if (id === TIMESTAMP_SCALE) scale = whole(data)
  }
  const codec = codecs.find((name) => name.startsWith("V_"))
  if (!webm || !codec || !CODECS.has(codec) || !width || !height) return null
  return {
    type: "video/webm",
    extension: "webm",
    width,
    height,
    seconds: (duration * scale) / NANOSECONDS,
  }
}

/** Why a video can't be shown when its app is featured, to follow the file's name. */
export function videoProblem({ width, height, seconds }: Pick<Video, "width" | "height" | "seconds">) {
  if (Math.min(width, height) < MIN_VIDEO_EDGE || Math.max(width, height) > MAX_VIDEO_EDGE)
    return `is ${width}×${height}; videos are ${MIN_VIDEO_EDGE} to ${MAX_VIDEO_EDGE} pixels on each side`
  if (!seconds) return "doesn't say how long it is"
  if (seconds > MAX_VIDEO_SECONDS)
    return `is ${Math.ceil(seconds)} seconds long; videos are up to ${MAX_VIDEO_SECONDS}`
  return null
}
