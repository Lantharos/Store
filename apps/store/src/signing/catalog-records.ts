import { DEFAULT_LOCALE, SHIPPED_STATUSES, STABLE } from "@schelf/protocol"
import { and, desc, eq, inArray, isNotNull, isNull, max, notExists, or } from "drizzle-orm"
import { among, db, schema } from "../db/client.ts"
import {
  type AppRecord,
  type AppRow,
  type ArtifactRow,
  blockedReleaseIds,
  groupBy,
  installsSince,
  listedPerChannel,
  type ReleaseRow,
} from "./records.ts"

export type CatalogRelease = Pick<
  ReleaseRow,
  "id" | "version" | "channel" | "format" | "permissions" | "requires" | "rolloutPercent" | "luftMinimum"
>
export type CatalogArtifact = Pick<ArtifactRow, "part" | "platform" | "format" | "size">

export interface CatalogRecord
  extends Pick<AppRecord, "app" | "publisher" | "listing" | "meta" | "installs30d"> {
  art: string | null
  artDark: string | null
  updated: Date
  /** Stable's releases, or the newest open channel's when nothing is out on stable. */
  offered: { release: CatalogRelease; artifacts: CatalogArtifact[] }[]
}

const shipped = inArray(schema.release.status, [...SHIPPED_STATUSES])

function newestShipped(ids: string[]) {
  const blocking = db
    .select({ id: schema.block.id })
    .from(schema.block)
    .where(
      and(
        eq(schema.block.releaseId, schema.release.id),
        isNull(schema.block.liftedAt),
        eq(schema.block.action, "block"),
      ),
    )
  return db
    .select({ appId: schema.release.appId, approvedAt: max(schema.release.approvedAt) })
    .from(schema.release)
    .where(and(among(schema.release.appId, ids), shipped, notExists(blocking)))
    .groupBy(schema.release.appId)
}

function shippedReleases(ids: string[]) {
  return db
    .select({
      id: schema.release.id,
      appId: schema.release.appId,
      version: schema.release.version,
      channel: schema.release.channel,
      format: schema.release.format,
      permissions: schema.release.permissions,
      requires: schema.release.requires,
      rolloutPercent: schema.release.rolloutPercent,
      luftMinimum: schema.release.luftMinimum,
      bridge: schema.release.bridge,
    })
    .from(schema.release)
    .where(and(among(schema.release.appId, ids), shipped))
    .orderBy(desc(schema.release.approvedAt))
}

/** What the catalog shows of each app: its English listing and what's out on stable, or on its newest channel open to everyone that hasn't ended. */
export async function loadCatalogApps(apps: AppRow[]): Promise<CatalogRecord[]> {
  if (apps.length === 0) return []
  const ids = apps.map((app) => app.id)
  const publisherIds = [...new Set(apps.map((app) => app.publisherId))]
  const [publishers, listings, metas, shots, releases, newest, closed, blocked, installs] = await Promise.all(
    [
      db.select().from(schema.publisher).where(among(schema.publisher.id, publisherIds)),
      db
        .select()
        .from(schema.listing)
        .where(and(among(schema.listing.appId, ids), eq(schema.listing.locale, DEFAULT_LOCALE))),
      db.select().from(schema.listingMeta).where(among(schema.listingMeta.appId, ids)),
      db
        .select({
          appId: schema.screenshot.appId,
          key: schema.screenshot.key,
          scheme: schema.screenshot.scheme,
        })
        .from(schema.screenshot)
        .where(among(schema.screenshot.appId, ids))
        .orderBy(schema.screenshot.position),
      shippedReleases(ids),
      newestShipped(ids),
      db
        .select({ appId: schema.channel.appId, name: schema.channel.name })
        .from(schema.channel)
        .where(
          and(
            among(schema.channel.appId, ids),
            or(eq(schema.channel.inviteOnly, true), isNotNull(schema.channel.endedInto)),
          ),
        ),
      blockedReleaseIds(ids),
      installsSince(ids, 30),
    ],
  )
  const shut = new Set(closed.map((row) => `${row.appId} ${row.name}`))
  const open = releases.filter(
    (release) =>
      !blocked.apps.has(release.appId) &&
      !blocked.releases.has(release.id) &&
      !release.bridge &&
      !shut.has(`${release.appId} ${release.channel}`),
  )
  const kept = [...groupBy(open, (release) => release.appId).values()].flatMap((list) => {
    const channel = list.some((release) => release.channel === STABLE) ? STABLE : list[0]!.channel
    return listedPerChannel(list.filter((release) => release.channel === channel))
  })
  const artifacts = groupBy(
    kept.length
      ? await db
          .select({
            releaseId: schema.artifact.releaseId,
            part: schema.artifact.part,
            platform: schema.artifact.platform,
            format: schema.artifact.format,
            size: schema.artifact.size,
          })
          .from(schema.artifact)
          .where(
            and(
              among(
                schema.artifact.releaseId,
                kept.map((release) => release.id),
              ),
              isNull(schema.artifact.part),
            ),
          )
      : [],
    (artifact) => artifact.releaseId,
  )
  const publisherById = new Map(publishers.map((publisher) => [publisher.id, publisher]))
  const listingsByApp = groupBy(listings, (row) => row.appId)
  const metaByApp = new Map(metas.map((meta) => [meta.appId, meta]))
  const shotsByApp = groupBy(shots, (shot) => shot.appId)
  const newestByApp = new Map(newest.map((row) => [row.appId, row.approvedAt]))
  const offeredByApp = groupBy(kept, (release) => release.appId)
  return apps.map((app) => {
    const publisher = publisherById.get(app.publisherId)!
    const pictures = shotsByApp.get(app.id) ?? []
    const dark = pictures.find((shot) => shot.scheme === "dark")
    const art = pictures.find((shot) => shot.scheme !== "dark") ?? dark
    return {
      app,
      publisher: { name: publisher.name, slug: publisher.slug, verified: publisher.verifiedAt !== null },
      listing: listingsByApp.get(app.id) ?? [],
      meta: metaByApp.get(app.id) ?? null,
      art: art?.key ?? null,
      artDark: dark?.key ?? null,
      updated: (!blocked.apps.has(app.id) && newestByApp.get(app.id)) || app.createdAt,
      offered: (offeredByApp.get(app.id) ?? []).map((release) => ({
        release,
        artifacts: artifacts.get(release.id) ?? [],
      })),
      installs30d: installs.get(app.id) ?? 0,
    }
  })
}
