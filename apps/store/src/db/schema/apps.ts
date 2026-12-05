import {
  APP_STATUSES,
  type ConfigFiles,
  FORMATS,
  type PartPlan,
  type Platform,
  type Privacy,
  UPDATERS,
  VISIBILITIES,
} from "@schelf/protocol"
import { sql } from "drizzle-orm"
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core"
import { createdAt } from "./columns.ts"
import { publisher } from "./publishers.ts"

export const namespace = sqliteTable(
  "namespace",
  {
    prefix: text("prefix").primaryKey(),
    publisherId: text("publisher_id")
      .notNull()
      .references(() => publisher.id, { onDelete: "cascade" }),
    proof: text("proof", { enum: ["dns", "well-known", "github", "manual"] }),
    proofValue: text("proof_value").notNull(),
    verifiedAt: integer("verified_at", { mode: "timestamp_ms" }),
    checkedAt: integer("checked_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("namespace_publisher").on(table.publisherId)],
)

export const app = sqliteTable(
  "app",
  {
    id: text("id").primaryKey(),
    publisherId: text("publisher_id")
      .notNull()
      .references(() => publisher.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    kind: text("kind", { enum: ["app", "extension"] }).notNull(),
    format: text("format", { enum: FORMATS }).notNull(),
    repository: text("repository"),
    repositoryId: text("repository_id"),
    licence: text("licence"),
    repositoryLicence: text("repository_licence"),
    distribution: text("distribution", { enum: ["open", "proprietary"] })
      .notNull()
      .default("open"),
    status: text("status", { enum: APP_STATUSES }).notNull().default("draft"),
    visibility: text("visibility", { enum: VISIBILITIES }).notNull().default("listed"),
    pageIndexed: integer("page_indexed", { mode: "boolean" }).notNull().default(false),
    latestFollowsRollout: integer("latest_follows_rollout", { mode: "boolean" }).notNull().default(false),
    updater: text("updater", { enum: UPDATERS }),
    listingRequestedAt: integer("listing_requested_at", { mode: "timestamp_ms" }),
    listingItem: text("listing_item"),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    statusBeforeDelete: text("status_before_delete", { enum: APP_STATUSES }),
    purgedAt: integer("purged_at", { mode: "timestamp_ms" }),
    replacedBy: text("replaced_by"),
    replacedNote: text("replaced_note"),
    configFiles: text("config_files", { mode: "json" }).$type<ConfigFiles>(),
    filesIgnored: integer("files_ignored", { mode: "boolean" }).notNull().default(false),
    platforms: text("platforms", { mode: "json" }).$type<Platform[]>(),
    privacy: text("privacy", { mode: "json" }).$type<Privacy>(),
    parts: text("parts", { mode: "json" }).$type<PartPlan["parts"]>().notNull().default(sql`'{}'`),
    tool: text("tool"),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("app_id_folded").on(sql`lower(${table.id})`),
    uniqueIndex("app_slug").on(table.publisherId, table.slug),
  ],
)

export const channel = sqliteTable(
  "channel",
  {
    appId: text("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keep: integer("keep"),
    gradual: integer("gradual", { mode: "boolean" }),
    endedInto: text("ended_into"),
    inviteOnly: integer("invite_only", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.appId, table.name] })],
)

export const channelInvite = sqliteTable(
  "channel_invite",
  {
    id: text("id").primaryKey(),
    appId: text("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    channel: text("channel").notNull(),
    email: text("email").notNull(),
    invitedBy: text("invited_by").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("channel_invite_email").on(table.appId, table.channel, table.email),
    index("channel_invite_person").on(table.email),
  ],
)

export const channelToken = sqliteTable(
  "channel_token",
  {
    id: text("id").primaryKey(),
    appId: text("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    channel: text("channel").notNull(),
    name: text("name").notNull(),
    hash: text("hash").notNull().unique(),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("channel_token_app").on(table.appId, table.channel)],
)

export const updaterSwitch = sqliteTable(
  "updater_switch",
  {
    id: text("id").primaryKey(),
    appId: text("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    fromUpdater: text("from_updater", { enum: UPDATERS }).notNull(),
    toUpdater: text("to_updater", { enum: UPDATERS }).notNull(),
    fromFormat: text("from_format", { enum: FORMATS }).notNull(),
    toFormat: text("to_format", { enum: FORMATS }).notNull(),
    startedBy: text("started_by").notNull(),
    firstReleaseId: text("first_release_id"),
    bridgeReleaseId: text("bridge_release_id"),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("updater_switch_app").on(table.appId)],
)

export const trustedPublisher = sqliteTable(
  "trusted_publisher",
  {
    id: text("id").primaryKey(),
    appId: text("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    ownerId: text("owner_id"),
    repositoryId: text("repository_id"),
    repository: text("repository").notNull(),
    workflow: text("workflow").notNull(),
    environment: text("environment"),
    ref: text("ref"),
    createdAt: createdAt(),
  },
  (table) => [
    index("trusted_publisher_repository").on(table.repositoryId),
    index("trusted_publisher_app").on(table.appId),
  ],
)

export const token = sqliteTable(
  "token",
  {
    id: text("id").primaryKey(),
    appId: text("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    publisherId: text("publisher_id")
      .notNull()
      .references(() => publisher.id, { onDelete: "cascade" }),
    hash: text("hash").notNull().unique(),
    name: text("name").notNull(),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (table) => [index("token_app").on(table.appId), index("token_publisher").on(table.publisherId)],
)

export const customDomain = sqliteTable("custom_domain", {
  domain: text("domain").primaryKey(),
  appId: text("app_id")
    .unique()
    .references(() => app.id, { onDelete: "cascade" }),
  publisherId: text("publisher_id")
    .unique()
    .references(() => publisher.id, { onDelete: "cascade" }),
  token: text("token").notNull(),
  provenAt: integer("proven_at", { mode: "timestamp_ms" }),
  hostnameId: text("hostname_id"),
  activeAt: integer("active_at", { mode: "timestamp_ms" }),
  waiting: text("waiting"),
  checkedAt: integer("checked_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
})
