import { env, exports } from "cloudflare:workers"
import { type AppIndex, paths, type SabineFeed } from "@schelf/protocol"
import { eq } from "drizzle-orm"
import { db, schema } from "../../src/db/client.ts"
import { ensureChannel } from "../../src/hosting/channels/channels.ts"
import { randomId } from "../../src/lib/ids.ts"
import { rebuildApps } from "../../src/signing/rebuild.ts"
import { person, publisherWithApp } from "../fixtures.ts"

const DL = "https://dl.schelf.store"
export type Updater = "electron" | "tauri" | "sabine"

let clock = Date.parse("2026-10-01T00:00:00Z")

export async function ship(
  appId: string,
  version: string,
  channel: string,
  updater: Updater = "electron",
  { percent = 100, status }: { percent?: number; status?: "in-review" } = {},
) {
  const id = randomId()
  const name = `notes-${version}.exe`
  await ensureChannel(appId, channel)
  clock += 86_400_000
  await db.insert(schema.release).values({
    id,
    appId,
    version,
    channel,
    origin: "oidc",
    format: updater === "sabine" ? "sabine" : "files",
    updater,
    manifest: "",
    requires: updater === "sabine" ? { sabine: "0.121" } : {},
    status: status ?? (percent === 100 ? "live" : "rolling-out"),
    rolloutPercent: percent,
    approvedAt: new Date(clock),
  })
  await db.insert(schema.artifact).values({
    id: randomId(),
    releaseId: id,
    name,
    platform: "windows-x86_64",
    format: updater === "sabine" ? "sabine" : "files",
    kind: updater === "sabine" ? "archive" : "exe",
    key: paths.artifact(appId, version, "windows-x86_64", name),
    size: 10,
    sha256: "a".repeat(64),
    sha512: "b".repeat(88),
    signature: "c2lnbmVk",
    executable: updater === "sabine" ? "Notes.exe" : null,
  })
  return id
}

export async function project(updater: Updater = "electron") {
  const created = await publisherWithApp(updater === "sabine" ? "sabine" : "files")
  await db
    .update(schema.app)
    .set({ status: "published", visibility: "unlisted", updater })
    .where(eq(schema.app.id, created.appId))
  const owner = await person("Mira", created.userId)
  const end = (name: string, into: string) =>
    owner.call("POST", `/apps/${created.appId}/channels/${name}/end`, { into })
  const remove = (name: string) => owner.call("DELETE", `/apps/${created.appId}/channels/${name}`)
  const reopen = (name: string) => owner.call("POST", `/apps/${created.appId}/channels/${name}/reopen`)
  const hosted = (path: string) =>
    exports.default.fetch(new Request(`${DL}/${created.publisherSlug}/notes/${path}`, { redirect: "manual" }))
  return { ...created, owner, end, reopen, remove, hosted }
}

export const signedIndex = async (appId: string) => {
  await rebuildApps([appId])
  return (await env.BUCKET.get(paths.app(appId)))!.json<AppIndex>()
}

export const sabineFeed = (appId: string, channel: string) =>
  env.BUCKET.get(paths.sabine(appId, channel)).then((object) => object!.json<SabineFeed>())
