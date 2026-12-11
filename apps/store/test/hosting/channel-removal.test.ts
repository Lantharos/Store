import { env } from "cloudflare:workers"
import { type AppSettings, paths } from "@schelf/protocol"
import { and, eq } from "drizzle-orm"
import { describe, expect, test } from "vitest"
import { db, schema } from "../../src/db/client.ts"
import { promote } from "../../src/hosting/channels/channels.ts"
import { randomId } from "../../src/lib/ids.ts"
import { rebuildApps } from "../../src/signing/rebuild.ts"
import { json } from "../fixtures.ts"
import { project, ship, signedIndex } from "./channel-fixtures.ts"

const present = async (key: string) => (await env.BUCKET.head(key)) !== null
const rowsOn = (table: typeof schema.channelInvite | typeof schema.channelToken, appId: string) =>
  db.$count(table, and(eq(table.appId, appId), eq(table.channel, "beta")))

describe("deleting a channel", () => {
  test("takes its releases, files, feeds and people with it, and its links say it's gone", async () => {
    const { appId, remove, hosted } = await project("sabine")
    await ship(appId, "1.0.0", "stable", "sabine")
    await ship(appId, "2.0.0-beta.1", "beta", "sabine")
    const gone = paths.artifact(appId, "2.0.0-beta.1", "windows-x86_64", "notes-2.0.0-beta.1.exe")
    await env.BUCKET.put(gone, "an early build")
    await db.insert(schema.channelInvite).values({
      id: randomId(),
      appId,
      channel: "beta",
      email: "ada@example.com",
      invitedBy: "Mira",
    })
    await db
      .insert(schema.channelToken)
      .values({ id: randomId(), appId, channel: "beta", name: "ci", hash: randomId() })
    await rebuildApps([appId])
    expect(await present(paths.sabine(appId, "beta"))).toBe(true)

    const settings = await json<AppSettings>(await remove("beta"))

    expect(settings.channels.map((channel) => channel.name)).toEqual(["stable"])
    expect(await db.$count(schema.release, eq(schema.release.appId, appId))).toBe(1)
    expect([await rowsOn(schema.channelInvite, appId), await rowsOn(schema.channelToken, appId)]).toEqual([
      0, 0,
    ])
    expect(await present(gone)).toBe(false)
    await rebuildApps([appId])
    expect(await present(paths.sabine(appId, "beta"))).toBe(false)
    expect((await signedIndex(appId)).releases.map((release) => release.version)).toEqual(["1.0.0"])
    const link = await hosted("@beta/latest/windows")
    expect(link.status).toBe(404)
    expect(await link.text()).toBe("There's no beta channel")
  })

  test("keeps the files of a version that was promoted to another channel", async () => {
    const { appId, owner, remove } = await project()
    const id = await ship(appId, "2.0.0", "beta")
    const kept = paths.artifact(appId, "2.0.0", "windows-x86_64", "notes-2.0.0.exe")
    await env.BUCKET.put(kept, "a build")
    const release = (await db.query.release.findFirst({ where: eq(schema.release.id, id) }))!
    await promote(release, "stable", owner.id)

    await json(await remove("beta"))

    expect(await present(kept)).toBe(true)
  })

  test("is refused for stable, a channel another one ended into, and one with a release in review", async () => {
    const { appId, end, remove } = await project()
    await ship(appId, "2.0.0-beta.1", "beta")
    await ship(appId, "3.0.0-nightly.1", "nightly")
    await ship(appId, "4.0.0-canary.1", "canary", "electron", { status: "in-review" })
    await json(await end("nightly", "beta"))

    expect((await remove("stable")).status).toBe(409)
    expect((await remove("nowhere")).status).toBe(404)
    expect((await remove("beta")).status).toBe(409)
    expect((await remove("canary")).status).toBe(409)
    expect(await db.$count(schema.release, eq(schema.release.appId, appId))).toBe(3)
  })
})
