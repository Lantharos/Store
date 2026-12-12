import { env } from "cloudflare:workers"
import {
  type ArtifactKind,
  CHECK_TITLES,
  type CheckResult,
  type ChecksDispatch,
  type ChecksReport,
  type Platform,
  paths,
  toolsOf,
} from "@schelf/protocol"
import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db, schema } from "../db/client.ts"
import { GitHubError, github } from "../github/api.ts"
import { type WorkflowClaims, workflowPath } from "../github/oidc.ts"
import { releaseRefusal } from "../hosting/listing.ts"
import { isInvitedKey, signedFileUrl } from "../invited/links.ts"
import { fail } from "../lib/http.ts"
import { recordHistory } from "../ops/events.ts"
import { previousRelease, saveChecks } from "../publishing/complete.ts"
import { type AppRow, type ArtifactRow, fileUrl, type ReleaseRow } from "../signing/records.ts"
import { notifyPublisher } from "./notify.ts"
import { routeRelease } from "./review.ts"

export const CHECKS_EVENT = "schelf-checks"
export const CHECKS_WORKFLOW = ".github/workflows/checks.yml"
export const MIRROR_WORKFLOW = ".github/workflows/mirror.yml"
const MAIN = "refs/heads/main"
const HOUR_MS = 3_600_000
const LONGEST_CHECKS_MS = 2 * HOUR_MS
const CHECKS_GIVE_UP_MS = 24 * HOUR_MS
const CHECKS_MINUTES = 3 * 60

export function requireStoreWorkflow(claims: WorkflowClaims, workflow: string) {
  if (
    claims.repository_id !== env.STORE_REPOSITORY_ID ||
    workflowPath(claims) !== workflow ||
    claims.ref !== MAIN
  )
    fail(403, `Only this store's own ${workflow} on main may call this`)
}

export async function dispatchChecks(
  release: ReleaseRow,
  app: AppRow,
  artifacts: ArtifactRow[],
  previous: ReleaseRow | null,
) {
  if (!env.GITHUB_TOKEN) {
    console.warn(`No GITHUB_TOKEN, so ${app.id} ${release.version} goes to review without the deeper checks`)
    return false
  }
  const tools = new Map(toolsOf(app).map((entry) => [entry.part, entry.name]))
  const payload: ChecksDispatch = {
    release: release.id,
    app: app.id,
    version: release.version,
    repository: app.distribution === "open" ? app.repository : null,
    scrutiny: {
      source: app.distribution === "open" ? "open" : "closed",
      strict: release.origin === "manual",
    },
    commit: release.origin === "oidc" ? release.commit : null,
    previous_commit: previous?.origin === "oidc" ? previous.commit : null,
    permissions: release.permissions,
    files: await Promise.all(
      artifacts.map(async (artifact) => ({
        name: artifact.name,
        platform: artifact.platform as Platform,
        kind: artifact.kind as ArtifactKind,
        url: isInvitedKey(artifact.key)
          ? await signedFileUrl(artifact.key, CHECKS_MINUTES)
          : fileUrl(artifact.key),
        sha256: artifact.sha256,
        tool: tools.get(artifact.part) ?? null,
      })),
    ),
    callback: `${env.PUBLIC_URL}/api/v1/checks/${release.id}`,
  }
  await github(`/repositories/${env.STORE_REPOSITORY_ID}/dispatches`, {
    method: "POST",
    body: JSON.stringify({ event_type: CHECKS_EVENT, client_payload: payload }),
  })
  return true
}

export async function acceptChecks(releaseId: string, report: ChecksReport) {
  const release = await db.query.release.findFirst({ where: eq(schema.release.id, releaseId) })
  if (!release) fail(404, "That release doesn't exist")
  if (release.status !== "checking") fail(409, "This release isn't waiting for checks")
  const checks = await recordSabine(
    release,
    await applyListingRule(release.appId, report.checks),
    report.sabine,
  )
  await saveChecks(release, checks)
  if (Object.keys(report.facts).length)
    await env.BUCKET.put(paths.check(release.appId, release.version, "facts"), JSON.stringify(report.facts), {
      httpMetadata: { contentType: "application/json" },
    })
  if (checks.some((check) => check.status === "failed")) {
    await db.update(schema.release).set({ status: "failed" }).where(eq(schema.release.id, release.id))
    recordHistory("release", release.id, failedChecks(checks))
    await notifyPublisher(release.id, "failed")
    return "failed" as const
  }
  await routeRelease(release.id)
  return (await db.query.release.findFirst({ where: eq(schema.release.id, release.id) }))!.status
}

const licenceDetail = z.object({
  declared: z.string().nullable(),
  detected: z.array(z.object({ licence: z.string() })),
})

async function applyListingRule(appId: string, checks: CheckResult[]) {
  const licence = licenceDetail.safeParse(checks.find((check) => check.name === "licence")?.detail)
  const [app] = await db
    .update(schema.app)
    .set({ repositoryLicence: licence.success ? (licence.data.detected[0]?.licence ?? null) : null })
    .where(eq(schema.app.id, appId))
    .returning()
  const refusal = await releaseRefusal(app!)
  if (!refusal) return checks
  return replacing(checks, { name: "licence", status: "failed", summary: refusal })
}

function replacing(checks: CheckResult[], replacement: CheckResult) {
  return checks.some((check) => check.name === replacement.name)
    ? checks.map((check) => (check.name === replacement.name ? replacement : check))
    : [...checks, replacement]
}

async function recordSabine(release: ReleaseRow, checks: CheckResult[], sabine: string | null) {
  const bundle = await db.query.artifact.findFirst({
    where: and(eq(schema.artifact.releaseId, release.id), eq(schema.artifact.format, "sabine")),
  })
  if (!bundle) return checks
  if (!sabine)
    return replacing(checks, {
      name: "inspection",
      status: "failed",
      summary: "No Sabine.toml in its bundles says which Sabine they were built for",
    })
  await db
    .update(schema.release)
    .set({ requires: { ...release.requires, sabine } })
    .where(eq(schema.release.id, release.id))
  return checks
}

/** The checks workflow can die without reporting, so anything past its time limit runs again, and fails after a day. */
export async function restartStalledChecks(now = new Date()) {
  const waiting = await db.select().from(schema.release).where(eq(schema.release.status, "checking"))
  const ageOf = (release: ReleaseRow) => now.getTime() - release.createdAt.getTime()
  for (const release of waiting.filter((release) => ageOf(release) > LONGEST_CHECKS_MS)) {
    if (ageOf(release) > CHECKS_GIVE_UP_MS) {
      await acceptChecks(release.id, {
        checks: [
          {
            name: "malware",
            status: "failed",
            summary: "The checks never finished, so publish a new release",
          },
        ],
        sabine: null,
        facts: {},
      })
      continue
    }
    const app = (await db.query.app.findFirst({ where: eq(schema.app.id, release.appId) }))!
    const artifacts = await db.select().from(schema.artifact).where(eq(schema.artifact.releaseId, release.id))
    const previous = await previousRelease(release)
    await dispatchChecks(release, app, artifacts, previous ?? null).catch((error: unknown) => {
      if (!(error instanceof GitHubError)) throw error
      console.error(`Couldn't restart the checks for ${app.id} ${release.version}: ${error.message}`)
    })
  }
}

export function failedChecks(checks: Pick<CheckResult, "name" | "status">[]) {
  const failed = checks.filter((check) => check.status === "failed").map((check) => CHECK_TITLES[check.name])
  return `Failed its checks: ${failed.join(", ")}`
}
