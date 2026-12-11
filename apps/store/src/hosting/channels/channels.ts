import { compareVersions, missingPlatforms, SHIPPED_STATUSES } from "@schelf/protocol"
import { and, desc, eq, inArray } from "drizzle-orm"
import { db, insertRows, schema } from "../../db/client.ts"
import { fail } from "../../lib/http.ts"
import { randomId } from "../../lib/ids.ts"
import { recordHistory, tellOps } from "../../ops/events.ts"
import { partPlan } from "../../publishing/parts.ts"
import { routeRelease } from "../../releases/review.ts"
import type { ReleaseRow } from "../../signing/records.ts"
import { refuseEnded } from "./ended.ts"

export function ensureChannel(appId: string, name: string) {
  return db.insert(schema.channel).values({ appId, name }).onConflictDoNothing()
}

const shipped = (status: string) => (SHIPPED_STATUSES as readonly string[]).includes(status)

export async function promote(release: ReleaseRow, channel: string, by: string, notes = release.notes) {
  if (!shipped(release.status)) fail(409, "Only a release that's out can be promoted")
  if (release.channel === channel) fail(409, `${release.version} is on ${channel} already`)
  await refuseEnded(release.appId, channel)
  const [current] = await db
    .select({ version: schema.release.version })
    .from(schema.release)
    .where(
      and(
        eq(schema.release.appId, release.appId),
        eq(schema.release.channel, channel),
        inArray(schema.release.status, [...SHIPPED_STATUSES]),
      ),
    )
    .orderBy(desc(schema.release.approvedAt))
    .limit(1)
  if (current && compareVersions(release.version, current.version) <= 0)
    fail(409, `${channel} already has ${current.version}, which isn't older than ${release.version}`)
  const taken = await db.$count(
    schema.release,
    and(
      eq(schema.release.appId, release.appId),
      eq(schema.release.channel, channel),
      eq(schema.release.version, release.version),
    ),
  )
  if (taken) fail(409, `${release.version} was already sent to ${channel}`)

  const id = randomId()
  const [artifacts, checks, app] = await Promise.all([
    db.select().from(schema.artifact).where(eq(schema.artifact.releaseId, release.id)),
    db.select().from(schema.check).where(eq(schema.check.releaseId, release.id)),
    db.query.app.findFirst({ where: eq(schema.app.id, release.appId) }),
  ])
  const missing = missingPlatforms(partPlan(app!), artifacts)
  if (missing.length)
    fail(
      422,
      `${release.version} has nothing for ${missing.map((each) => each.platform).join(", ")}, which schelf.toml asks every release for`,
    )
  await ensureChannel(release.appId, channel)
  await db.batch([
    db.insert(schema.release).values({
      ...release,
      id,
      channel,
      notes,
      promotedFrom: release.id,
      status: "checking",
      rolloutPercent: 0,
      rolloutPaused: false,
      rolloutSteppedAt: null,
      approvedBy: null,
      approvedAt: null,
      shellItem: null,
      createdAt: new Date(),
    }),
    ...insertRows(
      schema.artifact,
      artifacts.map((artifact) => ({ ...artifact, id: randomId(), releaseId: id })),
    ),
    ...insertRows(
      schema.check,
      checks.map((check) => ({ ...check, releaseId: id })),
    ),
  ])
  recordHistory("release", id, `Promoted from ${release.channel}`, by)
  if (release.shellReview === "waiting") tellOps({ type: "shell", release: id })
  await routeRelease(id)
  return id
}
