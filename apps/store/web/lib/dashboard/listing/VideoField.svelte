<script lang="ts">
  import Clapperboard from "@lucide/svelte/icons/clapperboard"
  import LoaderCircle from "@lucide/svelte/icons/loader-circle"
  import Trash2 from "@lucide/svelte/icons/trash-2"
  import { MAX_VIDEO_BYTES } from "@schelf/protocol"
  import FilePicker from "../../ui/fields/FilePicker.svelte"
  import { Task } from "../../ui/overlay/task.svelte.ts"
  import { toasts } from "../../ui/overlay/toasts.svelte.ts"
  import { api } from "../api/client.ts"
  import { endpoints } from "../api/endpoints.ts"

  let { appId, video = $bindable() }: { appId: string; video: string | null } = $props()
  const working = new Task()

  async function upload(files: File[]) {
    const file = files[0]!
    if (file.size > MAX_VIDEO_BYTES) {
      toasts.show("Videos can be up to 8 MB", "danger")
      return
    }
    await working.run(async () => {
      video = (await api.upload<{ url: string }>(endpoints.video(appId), file, "PUT")).url
      toasts.show("Video updated")
    })
  }

  const remove = () =>
    working.run(async () => {
      await api.delete(endpoints.video(appId))
      video = null
      toasts.show("Video removed")
    })
</script>

<div class="flex items-center gap-5">
  <div class="relative grid aspect-[16/10] w-40 shrink-0 place-items-center overflow-hidden rounded-xl bg-well text-ink-muted">
    {#if video}
      <video src={video} autoplay muted loop playsinline class="size-full object-cover"></video>
    {:else if !working.busy}
      <Clapperboard class="size-5" />
    {/if}
    {#if working.busy}<span class="absolute inset-0 grid place-items-center bg-raised/70"><LoaderCircle class="size-5 animate-spin" /></span>{/if}
  </div>
  <div>
    <div class="flex items-center gap-2">
      <FilePicker class="button button-sm button-quiet" accept="video/webm" disabled={working.busy} onpick={upload}>{video ? "Replace video" : "Add a video"}</FilePicker>
      {#if video}
        <button type="button" aria-label="Remove video" disabled={working.busy} onclick={remove} class="grid size-8 place-items-center rounded-lg text-danger hover:bg-well">
          <Trash2 class="size-4" />
        </button>
      {/if}
    </div>
    <p class="mt-1.5 text-[13px] text-ink-muted">Plays when it's featured. WebM, up to 30 seconds and 8 MB</p>
  </div>
</div>
