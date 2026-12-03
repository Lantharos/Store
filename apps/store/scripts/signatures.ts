import { readFileSync } from "node:fs"
import { join } from "node:path"
import {
  keyIdOf,
  paths,
  ROOT_KEY,
  sabineFeed,
  signatureEnvelope,
  trustedStoreKeys,
  verifyDocument,
  verifySabineFeed,
} from "@schelf/protocol"
import { $ } from "bun"

const BUCKET = "schelf-store"
const DATABASE = "a461f2c7-c13f-40bb-a9f7-23b32fb81181"
const SIGNED = ["index/", "invited/index/", paths.revocations]
const FEEDS = ["sabine/", "invited/sabine/"]
const OWN_JOBS = new Set([paths.catalog, paths.mirror, paths.revocations])
const RESIGNED_STATUSES = new Set(["published", "delisted", "pulled", "deleted"])
const READS_AT_ONCE = 8

interface Signed {
  key: string
  body: string
  feed: boolean
}

async function list(prefix: string) {
  const objects: { key: string }[] =
    await $`cf r2 objects list --bucket-name ${BUCKET} --prefix ${prefix} --per-page 1000`.json()
  if (objects.length >= 1000) throw new Error(`More than 1000 objects under ${prefix}`)
  return objects.map((object) => object.key).filter((key) => key.endsWith(".json"))
}

function read(key: string) {
  return $`cf r2 objects get ${key} --bucket-name ${BUCKET} --text`.text()
}

async function inBatches<T, R>(items: T[], run: (item: T) => Promise<R>) {
  const results: R[] = []
  for (let at = 0; at < items.length; at += READS_AT_ONCE)
    results.push(...(await Promise.all(items.slice(at, at + READS_AT_ONCE).map(run))))
  return results
}

async function published(): Promise<Signed[]> {
  const [documents, feeds] = await Promise.all([
    Promise.all(SIGNED.map(list)).then((keys) => keys.flat()),
    Promise.all(FEEDS.map(list)).then((keys) => keys.flat()),
  ])
  return inBatches(
    [...documents.map((key) => ({ key, feed: false })), ...feeds.map((key) => ({ key, feed: true }))],
    async (object) => ({ ...object, body: await read(object.key) }),
  )
}

function appOf({ key, body, feed }: Signed) {
  if (OWN_JOBS.has(key)) return key
  if (feed) return sabineFeed.parse(JSON.parse(body)).app_id
  const document = JSON.parse(body) as { project?: { id: string }; id?: string }
  return document.project?.id ?? document.id
}

async function verifies(keys: Map<string, string>, { key, body, feed }: Signed) {
  if (!feed)
    return verifyDocument(keys, body, signatureEnvelope.parse(JSON.parse(await read(paths.signature(key)))))
  const parsed = sabineFeed.parse(JSON.parse(body))
  const publicKey = parsed.key === undefined ? undefined : keys.get(parsed.key)
  return publicKey !== undefined && verifySabineFeed(publicKey, parsed)
}

async function plan(trustOut: string, signingPublicKey: string) {
  const keys = await trustedStoreKeys(
    ROOT_KEY.public_key,
    readFileSync(join(trustOut, paths.storeKeys), "utf8"),
    signatureEnvelope.parse(
      JSON.parse(readFileSync(join(trustOut, paths.signature(paths.storeKeys)), "utf8")),
    ),
  )
  const signingId = await keyIdOf(signingPublicKey)
  console.log(`${trustOut}: signed by root ${ROOT_KEY.id}, vouching for ${[...keys.keys()].join(", ")}`)
  if (keys.get(signingId) !== signingPublicKey) {
    console.log(`The store key ${signingId} isn't among them`)
    return false
  }
  const [{ results }]: [{ results: { id: string; status: string }[] }] =
    await $`cf d1 query ${DATABASE} --sql ${"SELECT id, status FROM app"}`.json()
  const resigned = new Set(results.filter((app) => RESIGNED_STATUSES.has(app.status)).map((app) => app.id))
  const objects = await published()
  const left = objects.filter((object) => {
    const app = appOf(object)
    return !app || !(OWN_JOBS.has(app) || resigned.has(app))
  })
  console.log(
    `Re-signing everything rebuilds ${resigned.size} apps, the catalog, the mirror and the revocation list, rewriting ${objects.length - left.length} of ${objects.length} signed files and feeds with store key ${signingId}.`,
  )
  for (const { key } of left) console.log(`left as it is: ${key}`)
  return left.length === 0
}

async function check() {
  const keys = await trustedStoreKeys(
    ROOT_KEY.public_key,
    await read(paths.storeKeys),
    signatureEnvelope.parse(JSON.parse(await read(paths.signature(paths.storeKeys)))),
  )
  console.log(
    `${paths.storeKeys}: signed by root ${ROOT_KEY.id}, vouching for ${[...keys.keys()].join(", ")}`,
  )
  const objects = await published()
  const verified = await inBatches(objects, (object) => verifies(keys, object))
  const failed = objects.filter((_, index) => !verified[index])
  console.log(`${objects.length - failed.length} of ${objects.length} signed files and feeds verify.`)
  for (const { key } of failed) console.log(`doesn't verify: ${key}`)
  return failed.length === 0
}

const [command, trustOut, signingPublicKey] = process.argv.slice(2)
if (command === "plan" && trustOut && signingPublicKey)
  process.exit((await plan(trustOut, readFileSync(signingPublicKey, "utf8").trim())) ? 0 : 1)
if (command === "check") process.exit((await check()) ? 0 : 1)
console.error("bun scripts/signatures.ts plan <trust-out dir> <store key .pub>")
console.error("bun scripts/signatures.ts check")
process.exit(1)
