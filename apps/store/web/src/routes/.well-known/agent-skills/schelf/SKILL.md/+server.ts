import { FILE_CACHE } from "#lib/server/cache.ts"
import { SKILL_MD } from "#lib/skills/skills.ts"

export const GET = () =>
  new Response(SKILL_MD, {
    headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": FILE_CACHE },
  })
