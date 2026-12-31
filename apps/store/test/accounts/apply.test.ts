import { env, exports } from "cloudflare:workers"
import { type ApiError, type ApplyResponse, sha256Hex } from "@schelf/protocol"
import { describe, expect, test } from "vitest"
import { person, publisherWithApp } from "../fixtures.ts"

const API = "https://schelf.store/api/v1"

function call(token: string, path: string, init: RequestInit) {
  return exports.default.fetch(
    new Request(`${API}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, ...init.headers },
    }),
  )
}

function fakePng(width: number, height: number, seed: number) {
  const bytes = new Uint8Array(40)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const view = new DataView(bytes.buffer)
  view.setUint32(16, width)
  view.setUint32(20, height)
  bytes[39] = seed
  return bytes
}

/** A WebM's header and tracks, without any frames. */
function fakeWebm(width: number, height: number, seconds: number) {
  const element = (id: number[], body: number[]) => [
    ...id,
    0x40 | (body.length >> 8),
    body.length & 0xff,
    ...body,
  ]
  const short = (value: number) => [value >> 8, value & 0xff]
  const letters = (text: string) => [...new TextEncoder().encode(text)]
  const duration = [...new Uint8Array(new Float64Array([seconds * 1000]).buffer)].reverse()
  return new Uint8Array([
    ...element([0x1a, 0x45, 0xdf, 0xa3], element([0x42, 0x82], letters("webm"))),
    ...element(
      [0x18, 0x53, 0x80, 0x67],
      [
        ...element([0x15, 0x49, 0xa9, 0x66], element([0x44, 0x89], duration)),
        ...element(
          [0x16, 0x54, 0xae, 0x6b],
          element(
            [0xae],
            [
              ...element([0x86], letters("V_VP9")),
              ...element([0xe0], [...element([0xb0], short(width)), ...element([0xba], short(height))]),
            ],
          ),
        ),
      ],
    ),
  ])
}

const schelf = (appId: string, extra = "") =>
  `id = "${appId}"\nformat = "appimage"\nlisting = "store"\nrepository = "mira/notes"\n${extra}`

async function apply(token: string, body: object) {
  return call(token, "/apply", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("applying the files", () => {
  test("the listing file wins over the dashboard, and the dashboard can't change it afterwards", async () => {
    const { appId, token, userId } = await publisherWithApp()
    await env.DB.prepare("UPDATE listing SET summary = 'Typed in the dashboard' WHERE app_id = ?")
      .bind(appId)
      .run()
    const response = await apply(token, {
      schelf_toml: schelf(appId, "[channels.nightly]\nkeep = 3\n"),
      listing_toml:
        'name = "Notes"\nsummary = "From the repository"\ncategories = ["Office"]\n[translations.de]\nsummary = "Aus dem Repository"\n',
    })
    expect(response.status).toBe(200)
    const result = (await response.json()) as ApplyResponse
    expect(result.applied).toBe(true)
    const rows = await env.DB.prepare(
      "SELECT locale, name, summary FROM listing WHERE app_id = ? ORDER BY locale",
    )
      .bind(appId)
      .all<{ locale: string; name: string; summary: string }>()
    expect(rows.results).toEqual([
      { locale: "de", name: "Notes", summary: "Aus dem Repository" },
      { locale: "en", name: "Notes", summary: "From the repository" },
    ])
    const channel = await env.DB.prepare("SELECT keep FROM channel WHERE app_id = ? AND name = 'nightly'")
      .bind(appId)
      .first<{ keep: number }>()
    expect(channel?.keep).toBe(3)
    const owner = await person("Mira", userId)
    const edit = await owner.call("PUT", `/apps/${appId}/listing/en`, {
      name: "Notes",
      summary: "Typed in the dashboard again",
      description: "",
      keywords: [],
    })
    expect(edit.status).toBe(409)
  })

  test("an upload token can't change who may download a channel; a person can", async () => {
    const { appId, token, userId } = await publisherWithApp()
    const body = {
      schelf_toml: schelf(appId, "[channels.beta]\ninvite_only = true\n"),
      listing_toml: 'name = "Notes"\nsummary = "Notes"\n',
    }
    const refused = await apply(token, body)
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as ApiError).error).toContain("channels.beta.invite_only")
    const command = await person("Mira", userId, "cli")
    expect(((await (await apply(command.token, body)).json()) as ApplyResponse).applied).toBe(true)
  })

  test("a mistake in a file is refused with the file, the key and what's allowed", async () => {
    const { appId, token } = await publisherWithApp()
    const response = await apply(token, {
      schelf_toml: schelf(appId, 'distribution = "closed"\n'),
      listing_toml: 'name = "Notes"\nsummary = "x"\n',
    })
    expect(response.status).toBe(422)
    const { config } = (await response.json()) as ApiError
    expect(config).toEqual([
      expect.objectContaining({ file: "schelf.toml", key: "distribution", allowed: ["open", "proprietary"] }),
    ])
  })

  test("images it doesn't have yet are asked for, and once sent the screenshots go in the file's order", async () => {
    const { appId, token } = await publisherWithApp()
    const shots = [fakePng(1280, 800, 1), fakePng(1280, 800, 2)]
    const media = await Promise.all(
      shots.map(async (bytes, index) => ({
        path: `store/${index}.png`,
        sha256: await sha256Hex(bytes),
        size: bytes.length,
      })),
    )
    const body = {
      schelf_toml: schelf(appId),
      listing_toml: 'name = "Notes"\nsummary = "Notes"\nscreenshots = ["1.png", "0.png"]\n',
      media,
    }
    const first = (await (await apply(token, body)).json()) as ApplyResponse
    expect(first.applied).toBe(false)
    expect(first.missing_media.sort()).toEqual(media.map((entry) => entry.sha256).sort())
    for (const [index, bytes] of shots.entries()) {
      const sent = await call(token, `/apply/media/${media[index]!.sha256}?app=${appId}`, {
        method: "PUT",
        headers: { "content-length": String(bytes.length) },
        body: bytes,
      })
      expect(sent.status).toBe(201)
    }
    const second = (await (await apply(token, body)).json()) as ApplyResponse
    expect(second.applied).toBe(true)
    const order = await env.DB.prepare("SELECT key FROM screenshot WHERE app_id = ? ORDER BY position")
      .bind(appId)
      .all<{ key: string }>()
    expect(order.results.map((row) => row.key)).toEqual([
      `media/${appId}/${media[1]!.sha256}.png`,
      `media/${appId}/${media[0]!.sha256}.png`,
    ])
  })

  test("a video is taken when it's short enough to loop, and refused with its length when it isn't", async () => {
    const { appId, token } = await publisherWithApp()
    const send = async (seconds: number) => {
      const bytes = fakeWebm(1280, 800, seconds)
      const sha256 = await sha256Hex(bytes)
      const sent = await call(token, `/apply/media/${sha256}?app=${appId}`, {
        method: "PUT",
        headers: { "content-length": String(bytes.length) },
        body: bytes,
      })
      expect(sent.status).toBe(201)
      const response = await apply(token, {
        schelf_toml: schelf(appId),
        listing_toml: 'name = "Notes"\nsummary = "Notes"\nvideo = "loop.webm"\n',
        media: [{ path: "store/loop.webm", sha256, size: bytes.length }],
      })
      return { response, sha256 }
    }
    const long = await send(45)
    expect(long.response.status).toBe(422)
    expect(((await long.response.json()) as ApiError).config).toEqual([
      expect.objectContaining({ key: "video", message: expect.stringContaining("45 seconds") }),
    ])
    const short = await send(12)
    expect(((await short.response.json()) as ApplyResponse).applied).toBe(true)
    const meta = await env.DB.prepare("SELECT video_key FROM listing_meta WHERE app_id = ?")
      .bind(appId)
      .first<{ video_key: string }>()
    expect(meta?.video_key).toBe(`media/${appId}/${short.sha256}.webm`)
  })

  test("systems, parts and the privacy declaration come from schelf.toml", async () => {
    const { appId, token } = await publisherWithApp()
    const result = (await (
      await apply(token, {
        schelf_toml: schelf(
          appId,
          'platforms = ["linux-x86_64"]\n[privacy]\ntelemetry = "opt-in"\nads = false\nai = "none"\n[parts.cli]\nfiles = ["notes-cli-*"]\nplatforms = ["linux-x86_64"]\n',
        ),
        listing_toml: 'name = "Notes"\nsummary = "Notes"\n',
      })
    ).json()) as ApplyResponse
    expect(result.changes.map((change) => change.key)).toEqual(
      expect.arrayContaining(["platforms", "parts.cli", "privacy"]),
    )
    const row = await env.DB.prepare("SELECT platforms, parts, privacy FROM app WHERE id = ?")
      .bind(appId)
      .first<{ platforms: string; parts: string; privacy: string }>()
    expect(JSON.parse(row!.platforms)).toEqual(["linux-x86_64"])
    expect(JSON.parse(row!.parts)).toEqual({ cli: { files: ["notes-cli-*"], platforms: ["linux-x86_64"] } })
    expect(JSON.parse(row!.privacy)).toEqual({ telemetry: "opt-in", ads: false, ai: "none" })
  })
})
