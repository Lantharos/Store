import type { CatalogEntry } from "@schelf/protocol"

const DAY_MS = 24 * 60 * 60_000
const WEEK_MS = 7 * DAY_MS
const MOST = 24
const NEW_DAYS = 60
const FRESH_DAYS = 30
const NEW = 1.5
const FRESH = 1.2
const WITH_VIDEO = 1.3
/** How much luck a week can bring, so the same few don't stay on top. */
const LUCK = 1.5
/** What's left of a score for each one already shown that it's like. */
const SAME_CATEGORY = 0.6
const SAME_KIND = 0.8
const SAME_PUBLISHER = 0.9

function luck(id: string, week: number) {
  let hash = 0x811c9dc5
  for (const letter of `${week}:${id}`) hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193) >>> 0
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d) >>> 0
  return 1 + ((hash ^ (hash >>> 13)) >>> 0) / 0xffffffff
}

const shown = (entry: CatalogEntry) =>
  entry.icon !== null && (entry.art ?? entry.video) !== null && Object.keys(entry.platforms).length > 0

/**
 * What to show first this week: what people install, what's new and what's been updated, with
 * some luck that changes every Monday, and never too much of the same after each other.
 */
export function featured(entries: CatalogEntry[], added: Map<string, Date>, now: Date) {
  const week = Math.floor((now.getTime() + 3 * DAY_MS) / WEEK_MS)
  const within = (date: Date, days: number) => now.getTime() - date.getTime() < days * DAY_MS
  const waiting = entries.filter(shown).map((entry) => ({
    entry,
    score:
      Math.log2(entry.installs_30d + 2) *
      (within(added.get(entry.id)!, NEW_DAYS) ? NEW : 1) *
      (within(new Date(entry.updated), FRESH_DAYS) ? FRESH : 1) *
      (entry.video ? WITH_VIDEO : 1) *
      luck(entry.id, week) ** LUCK,
  }))
  const chosen: string[] = []
  while (waiting.length && chosen.length < MOST) {
    const best = waiting.reduce((top, next) => (next.score > top.score ? next : top))
    waiting.splice(waiting.indexOf(best), 1)
    chosen.push(best.entry.id)
    for (const next of waiting) {
      if (next.entry.categories[0] === best.entry.categories[0]) next.score *= SAME_CATEGORY
      if (next.entry.kind === best.entry.kind) next.score *= SAME_KIND
      if (next.entry.publisher.slug === best.entry.publisher.slug) next.score *= SAME_PUBLISHER
    }
  }
  return chosen
}
