import { FILE_CACHE } from "#lib/server/cache.ts"
import { skillsIndex } from "#lib/skills/skills.ts"

export const GET = async () =>
  Response.json(await skillsIndex(), { headers: { "cache-control": FILE_CACHE } })
