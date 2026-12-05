import {
  type ArtifactKind,
  compareVersions,
  type HostedRelease,
  type Platform,
  SHIPPED_STATUSES,
  UPDATERS,
} from "@schelf/protocol"
import { and, desc, eq, inArray } from "drizzle-orm"
import { db, schema } from "../db/client.ts"
import { edgeValue } from "../lib/edge-cache.ts"
import { blockedReleaseIds, fileUrl } from "../signing/records.ts"

const NEWEST = 20

type ReleaseRow = typeof schema.release.$inferSelect

const shipped = (appId: string, channels: string[]) =>
  and(
    eq(schema.release.appId, appId),
    inArray(schema.release.channel, channels),
    inArray(schema.release.status, [...SHIPPED_STATUSES]),
  )

async function hosted(appId: string, releases: ReleaseRow[]): Promise<HostedRelease[]> {
  const blocked = await blockedReleaseIds([appId])
  if (blocked.apps.has(appId)) return []
  const open = releases.filter((release) => !blocked.releases.has(release.id))
  const artifacts = open.length
    ? await db
        .select()
        .from(schema.artifact)
        .where(
          inArray(
            schema.artifact.releaseId,
            open.map((release) => release.id),
          ),
        )
    : []
  return open.map((release) => ({
    version: release.version,
    channel: release.channel,
    published: (release.approvedAt ?? release.createdAt).toISOString(),
    notes: release.notes,
    rollout: release.rolloutPercent,
    bridge: release.bridge,
    updater: release.updater,
    files: artifacts
      .filter((artifact) => artifact.releaseId === release.id)
      .map((artifact) => ({
        part: artifact.part,
        platform: artifact.platform as Platform,
        kind: artifact.kind as ArtifactKind,
        name: artifact.name,
        url: fileUrl(artifact.key),
        size: artifact.size,
        sha256: artifact.sha256,
        sha512: artifact.sha512,
        signature: artifact.signature,
        attestation: artifact.attestationUrl,
        blockmapSize: artifact.blockmapSize,
      })),
  }))
}

/** The newest releases, and the last one of every updater that has dropped out of them, so an old updater's feed keeps finding its bridge. */
async function loadReleases(appId: string, channel: string) {
  const newest = await db
    .select()
    .from(schema.release)
    .where(shipped(appId, [channel]))
    .orderBy(desc(schema.release.approvedAt))
    .limit(NEWEST)
  const present = new Set(newest.map((release) => release.updater))
  const older = await Promise.all(
    UPDATERS.filter((updater) => !present.has(updater)).map((updater) =>
      db
        .select()
        .from(schema.release)
        .where(and(shipped(appId, [channel]), eq(schema.release.updater, updater)))
        .orderBy(desc(schema.release.approvedAt))
        .limit(1),
    ),
  )
  return hosted(appId, [...newest, ...older.flat()])
}

export async function versionReleases(appId: string, route: string[], version: string) {
  const releases = await db
    .select()
    .from(schema.release)
    .where(and(shipped(appId, route), eq(schema.release.version, version)))
  return hosted(appId, releases)
}

export function hostedReleases(appId: string, channel: string) {
  return edgeValue(`https://hosting.schelf.internal/releases/${encodeURIComponent(appId)}/${channel}`, () =>
    loadReleases(appId, channel),
  )
}

export async function linkReleases(appId: string, route: string[]) {
  const lists = await Promise.all(route.toReversed().map((channel) => hostedReleases(appId, channel)))
  return lists.flat()
}

/** A feed can't see the version asking, and electron-updater takes a lower one from a channel it's set to. */
export async function feedReleases(appId: string, route: string[]) {
  const releases = await linkReleases(appId, route)
  return route.length > 1
    ? releases.sort((left, right) => compareVersions(right.version, left.version))
    : releases
}
