import {
  type AppIndex,
  accessOf,
  type CatalogEntry,
  channelNow,
  channelPath,
  type Format,
  type IndexedRelease,
  type MirrorEntry,
  offeredIn,
  type Platform,
  type PlatformRelease,
  parseSabineVersion,
  partFormat,
  type SabineFeed,
  sabineTarget,
  type Unstamped,
} from "@schelf/protocol"
import type { schema } from "../db/client.ts"
import { partPlan } from "../publishing/parts.ts"
import { runsInShell } from "../releases/shell/files.ts"
import type { CatalogRecord, CatalogRelease } from "./catalog-records.ts"
import {
  type AppRecord,
  englishListing,
  fileUrl,
  type IndexedArtifact,
  mediaUrl,
  offeredByIndex,
  type ReleaseRow,
} from "./records.ts"

/** The first Sabine that holds an app to its `[sandbox]` declaration on Linux. */
const SABINE_CONFINES = parseSabineVersion("0.61")

function confinedBySabine(release: CatalogRelease) {
  const { major, build } = parseSabineVersion(release.requires.sabine!)
  return major > SABINE_CONFINES.major || (major === SABINE_CONFINES.major && build >= SABINE_CONFINES.build)
}

function accessFor(release: CatalogRelease | undefined) {
  if (!release) return accessOf(null)
  if (release.format === "sabine" && !confinedBySabine(release)) return "full"
  return accessOf(release.permissions)
}

function partFiles(record: AppRecord, artifacts: IndexedArtifact[], part: string | null) {
  const plan = partPlan(record.app)
  return artifacts.filter((artifact) => artifact.part === part && offeredIn(plan, artifact))
}

const partReleases = (record: AppRecord, part: string | null) =>
  record.releases.map(({ release, artifacts }) => ({
    release,
    artifacts: partFiles(record, artifacts, part),
  }))

const indexable = (record: AppRecord, invitedTo?: string) =>
  offeredByIndex(record, invitedTo).map(({ release, artifacts }) => ({
    release,
    artifacts: partFiles(record, artifacts, null),
  }))

export function catalogEntry(record: CatalogRecord): CatalogEntry {
  const english = englishListing(record)
  const plan = partPlan(record.app)
  const platforms: Partial<Record<Platform, PlatformRelease>> = {}
  for (const { release, artifacts } of record.offered) {
    for (const artifact of artifacts.filter((file) => offeredIn(plan, file))) {
      const target = artifact.platform as Platform
      platforms[target] ??= {
        version: release.version,
        format: artifact.format as Format,
        size: artifact.size,
        rollout: release.rolloutPercent,
      }
    }
  }
  return {
    id: record.app.id,
    kind: record.app.kind,
    name: english.name,
    summary: english.summary,
    icon: mediaUrl(record.meta?.iconKey),
    art: mediaUrl(record.art),
    art_dark: mediaUrl(record.artDark),
    video: mediaUrl(record.meta?.videoKey),
    brand_color: record.meta?.brandColor ?? null,
    categories: record.meta?.categories ?? [],
    keywords: english.keywords,
    publisher: record.publisher,
    platforms,
    access: accessFor(record.offered[0]?.release),
    updated: record.updated.toISOString(),
    installs_30d: record.installs30d,
  }
}

function indexedRelease(
  record: AppRecord,
  release: ReleaseRow,
  artifacts: IndexedArtifact[],
): IndexedRelease {
  return {
    version: release.version,
    channel: release.channel,
    published: (release.approvedAt ?? release.createdAt).toISOString(),
    notes: release.notes,
    rollout: { percent: release.rolloutPercent, paused: release.rolloutPaused },
    permissions: release.permissions,
    extension: release.extensionAccess,
    access: accessFor(release),
    requires: release.luftMinimum ? { ...release.requires, luft: release.luftMinimum } : release.requires,
    ...(record.app.kind === "extension" && {
      runs_in_shell: runsInShell(release, artifacts, record.publisher.verified),
    }),
    provenance: {
      origin: release.origin === "oidc" ? "github-actions" : "developer",
      repository: record.app.repository,
      workflow: release.workflow,
      ref: release.ref,
      commit: release.commit,
      run: release.runUrl,
    },
    artifacts: artifacts.map((artifact) => ({
      platform: artifact.platform as Platform,
      format: artifact.format as Format,
      kind: artifact.kind as IndexedRelease["artifacts"][number]["kind"],
      url: fileUrl(artifact.key),
      size: artifact.size,
      sha256: artifact.sha256,
      attestation: artifact.attestationUrl,
      executable: artifact.executable,
      deltas: artifact.deltas.map((delta) => ({
        from: delta.from,
        url: fileUrl(delta.key),
        size: delta.size,
        sha256: delta.sha256,
      })),
    })),
  }
}

/** The app's index; with `invitedTo`, the copy for people invited to that channel, with its releases in. */
export function appIndex(record: AppRecord, invitedTo?: string): Unstamped<AppIndex> {
  return {
    version: 1,
    generated: new Date().toISOString(),
    id: record.app.id,
    kind: record.app.kind,
    format: record.app.format,
    publisher: record.publisher,
    listing: Object.fromEntries(
      record.listing.map((entry) => [
        entry.locale,
        {
          name: entry.name,
          summary: entry.summary,
          description: entry.description,
          keywords: entry.keywords,
        },
      ]),
    ),
    icon: mediaUrl(record.meta?.iconKey),
    screenshots: record.screenshots.map((shot) => ({
      platform: shot.platform as Platform | null,
      url: fileUrl(shot.key),
      width: shot.width,
      height: shot.height,
      caption: shot.caption,
      scheme: shot.scheme,
    })),
    video: mediaUrl(record.meta?.videoKey),
    categories: record.meta?.categories ?? [],
    homepage: record.meta?.homepage ?? null,
    support: record.meta?.support ?? null,
    privacy_url: record.meta?.privacyUrl ?? null,
    content_rating: record.meta?.contentRating ?? null,
    brand_color: record.meta?.brandColor ?? null,
    licence: record.app.licence,
    repository: record.app.repository,
    distribution: record.app.distribution,
    ...(record.app.privacy ? { privacy: record.app.privacy } : {}),
    ...(record.app.replacedBy
      ? { replaced_by: { id: record.app.replacedBy, note: record.app.replacedNote ?? "" } }
      : {}),
    ...(record.endedChannels.size
      ? {
          ended_channels: Object.fromEntries(
            [...record.endedChannels.keys()].map((name) => [name, channelNow(name, record.endedChannels)]),
          ),
        }
      : {}),
    releases: indexable(record, invitedTo).map(({ release, artifacts }) =>
      indexedRelease(record, release, artifacts),
    ),
  }
}

function endedFeeds(record: AppRecord, feeds: Map<string, SabineFeed>) {
  return [...record.endedChannels.keys()].flatMap((name) => {
    const source = channelPath(name, record.endedChannels)
      .toReversed()
      .find((channel) => feeds.has(channel))
    return source ? [[name, { ...feeds.get(source)!, channel: name }] as const] : []
  })
}

/** Sabine's feed of each channel, for the app itself, or with `part` for a Sabine part under its own id. */
export function sabineFeeds(record: AppRecord, part: string | null = null): Map<string, SabineFeed> {
  const feeds = new Map<string, SabineFeed>()
  const settings = part ? record.app.parts[part]! : null
  for (const { release, artifacts } of partReleases(record, part)) {
    const sabine = settings ? artifacts.length > 0 : release.updater === "sabine"
    if (!sabine || feeds.has(release.channel)) continue
    feeds.set(release.channel, {
      schema: 1,
      app_id: settings?.id ?? record.app.id,
      version: release.version,
      channel: release.channel,
      published_at: String(Math.floor((release.approvedAt ?? release.createdAt).getTime() / 1000)),
      requires_sabine: parseSabineVersion(release.requires.sabine!),
      artifacts: Object.fromEntries(
        artifacts.map((artifact) => {
          const kind = artifact.kind as SabineFeed["artifacts"][string]["kind"]
          return [
            sabineTarget(artifact.platform, kind, kind !== "archive"),
            { url: fileUrl(artifact.key), sha256: artifact.sha256, kind, executable: artifact.executable },
          ]
        }),
      ),
      rollout: release.rolloutPercent,
      signature: "",
    })
  }
  return new Map([...feeds, ...endedFeeds(record, feeds)])
}

export const sabineParts = (record: AppRecord) =>
  Object.entries(record.app.parts).flatMap(([name, settings]) =>
    partFormat(settings) === "sabine" ? [name] : [],
  )

export function mirrorCatalogEntry(row: typeof schema.mirrorApp.$inferSelect): MirrorEntry {
  return {
    origin: "flathub",
    flathub: row.ref,
    id: row.id,
    kind: "app" as const,
    name: row.name,
    summary: row.summary,
    icon: row.icon,
    categories: row.categories,
    publisher: { name: row.publisher, verified: row.verified },
    updated: row.updatedAt.toISOString(),
    installs_30d: row.installs30d,
    rank: row.rank,
  }
}
