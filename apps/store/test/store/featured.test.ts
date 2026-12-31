import type { CatalogEntry } from "@schelf/protocol"
import { expect, test } from "vitest"
import { featured } from "../../src/storefront/featured.ts"

const WEEK_MS = 7 * 24 * 60 * 60_000
const MONDAY = new Date("2026-12-28T00:20:00Z")
const LONG_AGO = new Date("2026-01-01T00:00:00Z")

const entry = (id: string, more: Partial<CatalogEntry> = {}): CatalogEntry => ({
  id,
  kind: "app",
  name: id,
  summary: "",
  icon: "icon.svg",
  art: "shot.webp",
  art_dark: null,
  video: null,
  brand_color: null,
  categories: ["Office"],
  keywords: [],
  publisher: { name: "Mira", slug: "mira", verified: true },
  platforms: { "linux-x86_64": { version: "1.0", format: "sabine", size: 1, rollout: 100 } },
  access: "limited",
  updated: LONG_AGO.toISOString(),
  installs_30d: 100,
  ...more,
})

const rank = (entries: CatalogEntry[], now = MONDAY) =>
  featured(entries, new Map(entries.map(({ id }) => [id, LONG_AGO])), now)

const many = (count: number, more?: Partial<CatalogEntry>) =>
  Array.from({ length: count }, (_, index) => entry(`app-${index}`, more))

test("what's featured stays all week and changes on Monday", () => {
  const apps = many(12)
  const sunday = new Date(MONDAY.getTime() + WEEK_MS - 60 * 60_000)
  expect(rank(apps, sunday)).toEqual(rank(apps))
  expect(rank(apps, new Date(MONDAY.getTime() + WEEK_MS))).not.toEqual(rank(apps))
})

test("only what has something to show and to install is featured", () => {
  const ready = entry("ready")
  const filmed = entry("filmed", { art: null, video: "loop.webm" })
  const bare = entry("bare", { art: null })
  const soon = entry("soon", { platforms: {} })
  expect(rank([ready, filmed, bare, soon]).sort()).toEqual(["filmed", "ready"])
})

test("one busy category doesn't fill the front", () => {
  const office = many(8, { installs_30d: 400 })
  const game = entry("game", { categories: ["Game"], installs_30d: 60 })
  for (let week = 0; week < 20; week++)
    expect(rank([...office, game], new Date(MONDAY.getTime() + week * WEEK_MS)).indexOf("game")).toBeLessThan(
      5,
    )
})
