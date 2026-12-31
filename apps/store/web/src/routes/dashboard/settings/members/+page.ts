import { redirect } from "@sveltejs/kit"
import { session } from "#lib/dashboard/api/session.svelte.ts"
import { settingsHref } from "#lib/dashboard/settings/sections.ts"
import type { PageLoadEvent } from "./$types"

export async function load({ parent }: PageLoadEvent) {
  await parent()
  if (session.publisher!.kind === "person") redirect(307, settingsHref("profile"))
}
