import { publisher } from "#lib/api/store.ts"
import { STOREFRONT_CACHE } from "#lib/server/cache.ts"
import type { PageServerLoadEvent } from "./$types"

export async function load({ params, setHeaders }: PageServerLoadEvent) {
  setHeaders({ "cache-control": STOREFRONT_CACHE })
  return { publisher: await publisher(params.slug) }
}
