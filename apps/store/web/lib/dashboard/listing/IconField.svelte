<script lang="ts">
  import LoaderCircle from "@lucide/svelte/icons/loader-circle"
  import { MAX_ICON_BYTES } from "@schelf/protocol"
  import AppIcon from "../../store/apps/AppIcon.svelte"
  import FilePicker from "../../ui/fields/FilePicker.svelte"
  import { Task } from "../../ui/overlay/task.svelte.ts"
  import { toasts } from "../../ui/overlay/toasts.svelte.ts"
  import { api } from "../api/client.ts"
  import { endpoints } from "../api/endpoints.ts"

  let {
    appId,
    icon = $bindable(),
    name,
    locked,
  }: { appId: string; icon: string | null; name: string; locked: boolean } = $props()
  const uploading = new Task()

  async function upload(files: File[]) {
    const file = files[0]!
    if (file.size > MAX_ICON_BYTES) {
      toasts.show("Icons can be up to 1 MB", "danger")
      return
    }
    await uploading.run(async () => {
      icon = (await api.upload<{ url: string }>(endpoints.icon(appId), file, "PUT")).url
      toasts.show("Icon updated")
    })
  }
</script>

<div class="flex items-center gap-5">
  <div class="relative">
    <AppIcon src={icon} name={name || "?"} class="size-20 text-2xl" />
    {#if uploading.busy}<span class="absolute inset-0 grid place-items-center rounded-[22%] bg-raised/70"><LoaderCircle class="size-5 animate-spin" /></span>{/if}
  </div>
  {#if !locked}
    <div>
      <FilePicker class="button button-sm button-quiet" accept="image/svg+xml,image/png" disabled={uploading.busy} onpick={upload}>Replace icon</FilePicker>
      <p class="mt-1.5 text-[13px] text-ink-muted">Square SVG, or PNG from 512 px</p>
    </div>
  {/if}
</div>
