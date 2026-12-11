import { env } from "cloudflare:workers"
import { paths } from "@schelf/protocol"
import { and, asc, eq } from "drizzle-orm"
import { describe, expect, test } from "vitest"
import { db, schema } from "../../src/db/client.ts"
import { approve } from "../../src/releases/review.ts"
import { project, ship, signedIndex } from "./channel-fixtures.ts"

const present = async (key: string) => (await env.BUCKET.head(key)) !== null
const artifact = (appId: string, version: string) =>
  paths.artifact(appId, version, "windows-x86_64", `notes-${version}.exe`)

async function versionsOn(appId: string, channel: string) {
  const rows = await db
    .select({ version: schema.release.version })
    .from(schema.release)
    .where(and(eq(schema.release.appId, appId), eq(schema.release.channel, channel)))
    .orderBy(asc(schema.release.approvedAt))
  return rows.map((row) => row.version)
}

async function publish(appId: string, version: string, channel: string) {
  const id = await ship(appId, version, channel, "electron", { status: "in-review" })
  await approve(id, "Reviewer", { everyone: true })
}

const keep = (appId: string, channel: string, count: number) =>
  db
    .update(schema.channel)
    .set({ keep: count })
    .where(and(eq(schema.channel.appId, appId), eq(schema.channel.name, channel)))

describe("keeping old releases", () => {
  test("stable keeps its last 3, and what goes leaves its files and the signed index", async () => {
    const { appId } = await project()
    for (const version of ["1.0.0", "1.1.0", "1.2.0"]) await ship(appId, version, "stable")
    await env.BUCKET.put(artifact(appId, "1.0.0"), "an old build")

    await publish(appId, "1.3.0", "stable")

    expect(await versionsOn(appId, "stable")).toEqual(["1.1.0", "1.2.0", "1.3.0"])
    expect(await present(artifact(appId, "1.0.0"))).toBe(false)
    expect((await signedIndex(appId)).releases.map((release) => release.version)).not.toContain("1.0.0")
  })

  test("other channels keep their last 2 unless the app keeps more", async () => {
    const { appId } = await project()
    for (const version of ["2.0.0-beta.1", "2.0.0-beta.2"]) await ship(appId, version, "beta")
    for (const version of ["2.0.0-nightly.1", "2.0.0-nightly.2"]) await ship(appId, version, "nightly")
    await keep(appId, "nightly", 5)

    await publish(appId, "2.0.0-beta.3", "beta")
    await publish(appId, "2.0.0-nightly.3", "nightly")

    expect(await versionsOn(appId, "beta")).toEqual(["2.0.0-beta.2", "2.0.0-beta.3"])
    expect(await versionsOn(appId, "nightly")).toEqual([
      "2.0.0-nightly.1",
      "2.0.0-nightly.2",
      "2.0.0-nightly.3",
    ])
  })

  test("the last release everyone got stays while a newer one rolls out", async () => {
    const { appId } = await project()
    await ship(appId, "1.0.0", "stable")
    await ship(appId, "1.1.0", "stable", "electron", { percent: 10 })
    await keep(appId, "stable", 1)
    await db
      .update(schema.channel)
      .set({ gradual: true })
      .where(and(eq(schema.channel.appId, appId), eq(schema.channel.name, "stable")))
    const id = await ship(appId, "1.2.0", "stable", "electron", { status: "in-review" })

    await approve(id, "Reviewer")

    expect(await versionsOn(appId, "stable")).toEqual(["1.0.0", "1.2.0"])
  })

  test("a version promoted elsewhere keeps its files, and checks and deltas of removed versions go", async () => {
    const { appId } = await project()
    await ship(appId, "1.0.1", "stable")
    await ship(appId, "1.0.1", "beta")
    await ship(appId, "1.0.2", "stable")
    const promoted = artifact(appId, "1.0.1")
    const removed = paths.check(appId, "1.0.2", "facts")
    const toRemoved = paths.delta(appId, "1.0.1", "1.0.2", "linux-x86_64")
    const kept = paths.check(appId, "1.0.3", "facts")
    for (const key of [promoted, removed, toRemoved, kept]) await env.BUCKET.put(key, "{}")
    await keep(appId, "stable", 1)

    await publish(appId, "1.0.3", "stable")

    expect(await versionsOn(appId, "stable")).toEqual(["1.0.3"])
    expect(await Promise.all([promoted, removed, toRemoved, kept].map(present))).toEqual([
      true,
      false,
      false,
      true,
    ])
  })
})
