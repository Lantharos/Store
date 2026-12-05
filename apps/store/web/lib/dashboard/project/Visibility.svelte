<script lang="ts">
  import type { AppSettings } from "@schelf/protocol"
  import Switch from "../../ui/fields/Switch.svelte"
  import Group from "../../ui/group/Group.svelte"
  import Row from "../../ui/group/Row.svelte"
  import Confirm from "../../ui/overlay/Confirm.svelte"
  import { api } from "../api/client.ts"
  import { endpoints } from "../api/endpoints.ts"
  import { session } from "../api/session.svelte.ts"
  import { listingFile } from "../files/files.ts"
  import { saveHosting } from "./save.ts"

  let { settings = $bindable() }: { settings: AppSettings } = $props()
  const app = $derived(settings.app)
  const file = $derived(listingFile(settings))
  const onlyParts = $derived(!app.platforms && Object.keys(app.parts).length > 0)
  let asking = $state(false)
  let unlisting = $state(false)
  const listedOrAsking = $derived(app.visibility === "listed" || app.listing_requested)

  async function askToList() {
    settings = await api.post<AppSettings>(endpoints.listingRequest(app.id))
  }

  async function unlist() {
    settings = await api.post<AppSettings>(endpoints.unlist(app.id))
  }
</script>

<Group title="Who finds it" rows>
  <Row
    title={app.visibility === "listed" ? "Listed" : app.listing_requested ? "Waiting to be listed" : "Unlisted"}
    description={app.visibility === "listed"
      ? "In the store and in search"
      : app.listing_requested
        ? "You'll get an email when a reviewer decides"
        : "Only people with the link find it"}
  >
    {#if !file && app.visibility === "unlisted" && !app.listing_requested && !onlyParts && session.can("apps")}
      <button type="button" class="button button-sm button-quiet" onclick={() => (asking = true)}>Ask to be listed</button>
    {:else if !file && listedOrAsking && session.can("apps")}
      <button type="button" class="button button-sm button-quiet" onclick={() => (unlisting = true)}>{app.visibility === "listed" ? "Unlist" : "Stop asking"}</button>
    {/if}
  </Row>
  {#if app.visibility === "unlisted"}
    <Row title="Show the page in search engines">
      <Switch label="Show the page in search engines" checked={app.page_indexed} disabled={!!file} onchange={async (page_indexed) => (settings = await saveHosting(settings, { page_indexed }))} />
    </Row>
  {/if}
</Group>

<Confirm bind:open={asking} title="Ask to list {app.name}?" confirm="Ask to be listed" onconfirm={askToList}>
  <p class="text-[15px] leading-relaxed text-ink-soft">
    A person reviews the project and its latest release. Once listed, every release is reviewed before it goes out. Links and updates keep working throughout.
  </p>
</Confirm>

<Confirm bind:open={unlisting} title={app.visibility === "listed" ? `Unlist ${app.name}?` : "Stop asking to be listed?"} confirm={app.visibility === "listed" ? "Unlist" : "Stop asking"} onconfirm={unlist}>
  <p class="text-[15px] leading-relaxed text-ink-soft">It leaves the store and search. Links and updates keep working.</p>
</Confirm>
