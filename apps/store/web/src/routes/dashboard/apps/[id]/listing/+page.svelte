<script lang="ts">
  import { appSettings } from "#lib/dashboard/apps/context.ts"
  import Editor from "#lib/dashboard/listing/Editor.svelte"
  import { goto } from "$app/navigation"

  const settings = $derived(appSettings()())
  const data = $derived(settings.data!)
  const declared = $derived(data.app.listing_declared)

  $effect(() => {
    if (declared) void goto(`/dashboard/apps/${data.app.id}`, { replaceState: true })
  })
</script>

<svelte:head><title>Listing · {data.app.name} · Schelf for developers</title></svelte:head>

{#if !declared}
  {#key data.app.id}
    <Editor settings={data} onsaved={(next) => settings.set(next)} />
  {/key}
{/if}
