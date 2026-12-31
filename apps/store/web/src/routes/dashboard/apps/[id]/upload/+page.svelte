<script lang="ts">
  import { appSettings } from "#lib/dashboard/apps/context.ts"
  import UploadForm from "#lib/dashboard/upload/UploadForm.svelte"
  import { goto } from "$app/navigation"

  const settings = $derived(appSettings()())
  const app = $derived(settings.data!.app)
</script>

<svelte:head><title>Upload · {app.name} · Schelf for developers</title></svelte:head>

<h1 class="text-[28px] leading-tight font-semibold tracking-[-0.02em]">Upload a release</h1>
<p class="mt-1.5 text-[15px] text-ink-soft">A person reviews it before it goes out.</p>
<div class="mt-8"><UploadForm settings={settings.data!} onsent={(release) => goto(`/dashboard/apps/${app.id}/releases/${release}`)} /></div>
