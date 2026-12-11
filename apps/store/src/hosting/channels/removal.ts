import { STABLE } from "@schelf/protocol"
import { and, eq, inArray, notExists } from "drizzle-orm"
import { alias } from "drizzle-orm/sqlite-core"
import { db, schema } from "../../db/client.ts"
import { fail } from "../../lib/http.ts"
import { recordHistory } from "../../ops/events.ts"
import { resignApp } from "../../signing/queue.ts"
import type { AppRow } from "../../signing/records.ts"
import { removeReleaseFiles } from "./release-files.ts"

const ON_ITS_WAY = ["checking", "in-review"] as const

function nothingOnItsWay(appId: string, name: string) {
  const waiting = alias(schema.release, "waiting")
  return notExists(
    db
      .select({ id: waiting.id })
      .from(waiting)
      .where(
        and(eq(waiting.appId, appId), eq(waiting.channel, name), inArray(waiting.status, [...ON_ITS_WAY])),
      ),
  )
}

/** Deletes a channel with every release on it, the files no other release uses, and who it was shared with. */
export async function deleteChannel(app: AppRow, name: string, by: string) {
  if (name === STABLE) fail(409, "Stable can't be deleted")
  const channels = await db.select().from(schema.channel).where(eq(schema.channel.appId, app.id))
  if (!channels.some((row) => row.name === name)) fail(404, `There's no ${name} channel`)
  const following = channels.find((row) => row.endedInto === name)
  if (following)
    fail(
      409,
      `${following.name} ended into ${name}. Reopen ${following.name} or end it into another channel first`,
    )

  const quiet = nothingOnItsWay(app.id, name)
  const [releases, , , deleted] = await db.batch([
    db
      .delete(schema.release)
      .where(and(eq(schema.release.appId, app.id), eq(schema.release.channel, name), quiet))
      .returning({ id: schema.release.id, appId: schema.release.appId, version: schema.release.version }),
    db
      .delete(schema.channelInvite)
      .where(and(eq(schema.channelInvite.appId, app.id), eq(schema.channelInvite.channel, name), quiet)),
    db
      .delete(schema.channelToken)
      .where(and(eq(schema.channelToken.appId, app.id), eq(schema.channelToken.channel, name), quiet)),
    db
      .delete(schema.channel)
      .where(and(eq(schema.channel.appId, app.id), eq(schema.channel.name, name), quiet))
      .returning({ name: schema.channel.name }),
  ])
  if (!deleted.length)
    fail(409, `A release on ${name} is still being checked or reviewed. Delete it once that's decided`)
  await removeReleaseFiles(releases)
  recordHistory(
    "app",
    app.id,
    `Deleted ${name} with its ${releases.length} release${releases.length === 1 ? "" : "s"}`,
    by,
  )
  await resignApp(app.id)
}
