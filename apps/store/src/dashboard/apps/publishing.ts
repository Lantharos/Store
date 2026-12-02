import {
  addTrustedPublisher,
  type CreatedToken,
  createToken,
  sha256Hex,
  TOKEN_PREFIX,
  type TrustedPublisher,
} from "@schelf/protocol"
import { and, eq, isNull } from "drizzle-orm"
import { Hono } from "hono"
import type { SignedInVars } from "../../auth/session.ts"
import { db, schema } from "../../db/client.ts"
import { trustableRepository } from "../../github/api.ts"
import { fail, readBody } from "../../lib/http.ts"
import { randomId } from "../../lib/ids.ts"
import { DAY_MS } from "../../lib/time.ts"
import { recordHistory } from "../../ops/events.ts"
import { appAccess } from "../../publishers/access.ts"
import { githubAccount } from "../access.ts"

const TOKEN_DAYS = 365
const TOKEN_BYTES = 32

export const publishingRoutes = new Hono<SignedInVars>()

publishingRoutes.post("/:id/trusted-publishers", async (c) => {
  const { app } = await appAccess(c.var.viewer, c.req.param("id"), "apps")
  const input = await readBody(c, addTrustedPublisher)
  const account = await githubAccount(c.var.viewer.id)
  const repo = await trustableRepository(input.repository, account)
  if (!repo)
    fail(
      422,
      `GitHub has no repository ${input.repository} that you can see in your account or organizations`,
    )
  const row = {
    id: randomId(),
    appId: app.id,
    ownerId: repo.ownerId,
    repositoryId: repo.id,
    repository: repo.name,
    workflow: input.workflow,
    environment: input.environment ?? null,
    ref: input.ref ?? null,
    createdAt: new Date(),
  }
  await db.insert(schema.trustedPublisher).values(row)
  recordHistory(
    "app",
    app.id,
    `Trusted ${row.repository}, ${row.workflow}${row.ref ? ` on ${row.ref}` : ""} to publish`,
    c.var.viewer.name,
  )
  return c.json(
    {
      id: row.id,
      owner_id: row.ownerId,
      repository_id: row.repositoryId,
      repository: row.repository,
      workflow: row.workflow,
      environment: row.environment,
      ref: row.ref,
      created_at: row.createdAt.toISOString(),
    } satisfies TrustedPublisher,
    201,
  )
})

publishingRoutes.delete("/:id/trusted-publishers/:publisher", async (c) => {
  const { app } = await appAccess(c.var.viewer, c.req.param("id"), "apps")
  const [removed] = await db
    .delete(schema.trustedPublisher)
    .where(
      and(
        eq(schema.trustedPublisher.id, c.req.param("publisher")),
        eq(schema.trustedPublisher.appId, app.id),
      ),
    )
    .returning({ repository: schema.trustedPublisher.repository })
  if (removed) recordHistory("app", app.id, `Stopped trusting ${removed.repository}`, c.var.viewer.name)
  return c.body(null, 204)
})

publishingRoutes.post("/:id/tokens", async (c) => {
  const { app } = await appAccess(c.var.viewer, c.req.param("id"), "apps")
  const { name } = await readBody(c, createToken)
  const token = `${TOKEN_PREFIX}${randomId(TOKEN_BYTES)}`
  const now = new Date()
  const row = {
    id: randomId(),
    appId: app.id,
    publisherId: app.publisherId,
    hash: await sha256Hex(token),
    name,
    expiresAt: new Date(now.getTime() + TOKEN_DAYS * DAY_MS),
    createdAt: now,
  }
  await db.insert(schema.token).values(row)
  recordHistory("app", app.id, `Made the upload token ${name}`, c.var.viewer.name)
  return c.json(
    {
      id: row.id,
      name,
      token,
      last_used_at: null,
      expires_at: row.expiresAt.toISOString(),
      revoked_at: null,
    } satisfies CreatedToken,
    201,
  )
})

publishingRoutes.delete("/:id/tokens/:token", async (c) => {
  const { app } = await appAccess(c.var.viewer, c.req.param("id"), "apps")
  const [revoked] = await db
    .update(schema.token)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(schema.token.id, c.req.param("token")),
        eq(schema.token.appId, app.id),
        isNull(schema.token.revokedAt),
      ),
    )
    .returning({ name: schema.token.name })
  if (revoked) recordHistory("app", app.id, `Revoked the upload token ${revoked.name}`, c.var.viewer.name)
  return c.body(null, 204)
})
