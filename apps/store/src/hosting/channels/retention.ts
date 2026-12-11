import { keptByDefault, SHIPPED_STATUSES } from "@schelf/protocol"
import { and, desc, eq } from "drizzle-orm"
import { among, db, schema } from "../../db/client.ts"
import { recordHistory } from "../../ops/events.ts"
import type { Removed } from "./release-files.ts"

const NEVER_PRUNED = new Set(["uploading", "checking", "in-review", "pulled"])

type Candidate = Removed & {
  status: string
  bridge: boolean
  approvedAt: Date | null
  luftMinimum: string | null
}

const SHIPPED: readonly string[] = SHIPPED_STATUSES

function spared(releases: Candidate[]) {
  const shipped = releases
    .filter((release) => SHIPPED.includes(release.status))
    .toSorted((a, b) => b.approvedAt!.getTime() - a.approvedAt!.getTime())
  const forOlderLuft = Map.groupBy(
    shipped.filter((release) => release.luftMinimum !== null),
    (release) => release.luftMinimum,
  )
  return new Set([
    shipped[0],
    shipped.find((release) => release.status === "live"),
    ...[...forOlderLuft.values()].map((group) => group[0]),
  ])
}

/** Deletes the rows of a channel's oldest releases past the number it keeps and returns them, for their files
 * to go once the indexes are signed without them. It spares releases still on their way, pulled ones the
 * revocation list names, bridges, the one the channel offers, the last one everyone got, which links serve
 * during a rollout and people fall back to if the newer one is withdrawn, and the newest for each Luft
 * version a release needs, which the index keeps for people on an older Luft. */
export async function pruneChannel(appId: string, channel: string): Promise<Removed[]> {
  const [settings, releases] = await Promise.all([
    db.query.channel.findFirst({
      where: and(eq(schema.channel.appId, appId), eq(schema.channel.name, channel)),
    }),
    db
      .select({
        id: schema.release.id,
        appId: schema.release.appId,
        version: schema.release.version,
        status: schema.release.status,
        bridge: schema.release.bridge,
        approvedAt: schema.release.approvedAt,
        luftMinimum: schema.release.luftMinimum,
      })
      .from(schema.release)
      .where(and(eq(schema.release.appId, appId), eq(schema.release.channel, channel)))
      .orderBy(desc(schema.release.createdAt), desc(schema.release.approvedAt)),
  ])
  const counted = releases.filter((release) => !release.bridge && !NEVER_PRUNED.has(release.status))
  const kept = spared(counted)
  const past = counted.slice(settings?.keep ?? keptByDefault(channel)).filter((release) => !kept.has(release))
  if (!past.length) return []
  await db.delete(schema.release).where(
    among(
      schema.release.id,
      past.map((release) => release.id),
    ),
  )
  recordHistory(
    "app",
    appId,
    `Removed ${past.length} old ${channel} release${past.length === 1 ? "" : "s"} past the channel's limit`,
  )
  return past
}
