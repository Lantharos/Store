import { env } from "cloudflare:workers"
import { INVITED_PREFIX } from "@schelf/protocol"
import { among, db, schema } from "../../db/client.ts"
import { removeFiles } from "../deletion.ts"

export type Removed = { id: string; appId: string; version: string }

/** The files of each removed version no release uses anymore, its checks and the deltas that lead to it
 * included. A promoted release shares its version's files, so they stay while either one does. */
async function versionFiles(releases: Removed[]) {
  const apps = [...new Set(releases.map((release) => release.appId))]
  const remaining = await db
    .select({ appId: schema.release.appId, version: schema.release.version })
    .from(schema.release)
    .where(among(schema.release.appId, apps))
  const used = new Set(remaining.map((release) => `${release.appId}/${release.version}`))
  const gone = [...new Set(releases.map((release) => `${release.appId}/${release.version}`))].filter(
    (version) => !used.has(version),
  )
  const folders = gone.flatMap((version) => [`apps/${version}/`, `${INVITED_PREFIX}apps/${version}/`])
  const deltas: string[] = []
  for (const appId of apps) {
    const leadingToGone = gone
      .filter((version) => version.startsWith(`${appId}/`))
      .map((version) => `-${version.slice(appId.length + 1)}/`)
    if (!leadingToGone.length) continue
    let cursor: string | undefined
    do {
      const page = await env.BUCKET.list({ prefix: `apps/${appId}/deltas/`, cursor })
      deltas.push(
        ...page.objects
          .map((object) => object.key)
          .filter((key) => leadingToGone.some((ending) => key.includes(ending))),
      )
      cursor = page.truncated ? page.cursor : undefined
    } while (cursor)
  }
  return { folders, deltas }
}

/** Removes the files of each release whose version no release uses anymore. */
export async function removeReleaseFiles(releases: Removed[]) {
  if (!releases.length) return
  const { folders, deltas } = await versionFiles(releases)
  await removeFiles(folders, deltas)
}
