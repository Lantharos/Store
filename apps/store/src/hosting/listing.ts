import { waitUntil } from "cloudflare:workers"
import {
  DEFAULT_LOCALE,
  type Distribution,
  hasAppPart,
  licencedInBoth,
  osiLicence,
  SHIPPED_STATUSES,
  type Visibility,
} from "@schelf/protocol"
import { and, eq, inArray } from "drizzle-orm"
import { db, schema } from "../db/client.ts"
import { fail } from "../lib/http.ts"
import { sendNotice } from "../mail/notices/send.ts"
import { listingMail } from "../mail/notices/templates/listing.ts"
import { recordHistory, tellOps } from "../ops/events.ts"
import { partPlan } from "../publishing/parts.ts"
import { resignApp } from "../signing/queue.ts"
import type { AppRow } from "../signing/records.ts"
import { reindexApp } from "../storefront/indexing.ts"

const NEEDS_VERIFICATION = {
  proprietary: "Closed-source apps can be listed once your publisher is verified",
  open: "To list it before your publisher is verified, declare an OSI licence in schelf.toml that matches the repository's LICENSE file",
}

type Listable = Pick<AppRow, "distribution" | "licence" | "repositoryLicence">

const listableUnverified = (app: Listable) =>
  app.distribution === "open" && licencedInBoth(app.licence, app.repositoryLicence)

export async function publisherVerified(app: Pick<AppRow, "publisherId">) {
  const publisher = await db.query.publisher.findFirst({
    where: eq(schema.publisher.id, app.publisherId),
    columns: { verifiedAt: true },
  })
  return publisher!.verifiedAt !== null
}

async function unlistableReason(app: AppRow) {
  if (listableUnverified(app) || (await publisherVerified(app))) return null
  return NEEDS_VERIFICATION[app.distribution]
}

export const startingVisibility = (
  publisher: { verifiedAt: Date | null },
  input: { visibility: Visibility; distribution: Distribution; licence?: string },
) =>
  publisher.verifiedAt !== null || (input.distribution === "open" && osiLicence(input.licence ?? null))
    ? input.visibility
    : "unlisted"

export async function refuseUnlistableChange(app: AppRow, next: Pick<AppRow, "distribution" | "licence">) {
  const unchanged = next.distribution === app.distribution && next.licence === app.licence
  if (unchanged || app.visibility !== "listed") return
  if (next.distribution === "open" && osiLicence(next.licence)) return
  if (!(await publisherVerified(app))) fail(403, NEEDS_VERIFICATION[next.distribution])
}

export async function releaseRefusal(app: AppRow) {
  if (app.visibility !== "listed") return null
  return unlistableReason(app)
}

export async function listingRefusal(app: AppRow) {
  if (app.visibility === "listed") return "It's listed already"
  if (app.listingRequestedAt) return "It's waiting for a reviewer already"
  if (app.tool) return "A command-line tool has no store page; people find it on its project's page"
  if (!hasAppPart(partPlan(app)))
    return "A project of only named parts hosts releases; add platforms for the app to list it"
  const shipped = await db.$count(
    schema.release,
    and(eq(schema.release.appId, app.id), inArray(schema.release.status, [...SHIPPED_STATUSES])),
  )
  if (!shipped) return "Publish a release first; the reviewer looks at it with the listing"
  return unlistableReason(app)
}

export async function requestListing(app: AppRow, by: string) {
  const refusal = await listingRefusal(app)
  if (refusal) fail(409, refusal)
  await db
    .update(schema.app)
    .set({ listingRequestedAt: new Date(), listingItem: null })
    .where(eq(schema.app.id, app.id))
  tellOps({ type: "listing", app: app.id })
  recordHistory("app", app.id, "Asked to be listed", by)
}

export const listedOrAsking = (app: Pick<AppRow, "visibility" | "listingRequestedAt">) =>
  app.visibility === "listed" || app.listingRequestedAt !== null

export async function unlist(app: AppRow, by: string) {
  if (!listedOrAsking(app)) return
  await db
    .update(schema.app)
    .set({ visibility: "unlisted", listingRequestedAt: null, listingItem: null })
    .where(eq(schema.app.id, app.id))
  recordHistory("app", app.id, app.visibility === "listed" ? "Unlisted" : "Stopped asking to be listed", by)
  await Promise.all([resignApp(app.id), reindexApp(app.id)])
}

export async function decideListing(
  appId: string,
  decision: { listed: boolean; by: string; reason?: string },
) {
  if (decision.listed) await refuseUnlistable(appId)
  const [app] = await db
    .update(schema.app)
    .set({
      listingRequestedAt: null,
      listingItem: null,
      ...(decision.listed && { visibility: "listed" as const }),
    })
    .where(eq(schema.app.id, appId))
    .returning()
  if (!app) fail(404, "That project doesn't exist")
  if (decision.listed) await Promise.all([resignApp(appId), reindexApp(appId)])
  recordHistory("app", appId, decision.listed ? "Listed" : `Kept unlisted: ${decision.reason}`, decision.by)
  waitUntil(tellMembers(app, decision))
}

async function refuseUnlistable(appId: string) {
  const app = await db.query.app.findFirst({ where: eq(schema.app.id, appId) })
  if (!app) fail(404, "That project doesn't exist")
  if (!app.listingRequestedAt) fail(409, "It isn't asking to be listed any more")
  const unlistable = await unlistableReason(app)
  if (unlistable) fail(409, unlistable)
}

export async function unlistUnverifiable(publisherId: string, by: string) {
  const listed = await db.query.app.findMany({
    where: and(eq(schema.app.publisherId, publisherId), eq(schema.app.visibility, "listed")),
    columns: { id: true, distribution: true, licence: true, repositoryLicence: true },
  })
  const unlisting = listed.filter((app) => !listableUnverified(app)).map((app) => app.id)
  if (!unlisting.length) return
  await db.update(schema.app).set({ visibility: "unlisted" }).where(inArray(schema.app.id, unlisting))
  for (const id of unlisting)
    recordHistory("app", id, "Unlisted: it needs a verified publisher to stay listed", by)
  await Promise.all(unlisting.map(reindexApp))
}

async function tellMembers(app: AppRow, decision: { listed: boolean; reason?: string }) {
  const rows = await db
    .select({ email: schema.user.email, publisher: schema.publisher.name, name: schema.listing.name })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .innerJoin(schema.publisher, eq(schema.publisher.id, schema.member.publisherId))
    .leftJoin(
      schema.listing,
      and(eq(schema.listing.appId, app.id), eq(schema.listing.locale, DEFAULT_LOCALE)),
    )
    .where(eq(schema.member.publisherId, app.publisherId))
  await Promise.all(
    rows.map((row) =>
      sendNotice(
        row.email,
        listingMail({
          appId: app.id,
          name: row.name ?? app.slug,
          publisher: row.publisher,
          listed: decision.listed,
          reason: decision.reason,
        }),
      ),
    ),
  )
}
