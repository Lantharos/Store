<script lang="ts">
  import FileText from "@lucide/svelte/icons/file-text"
  import { session } from "../api/session.svelte.ts"

  let { file, appId }: { file: string; appId: string } = $props()
</script>

<div class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-group bg-raised px-5 py-3.5">
  <FileText class="size-[18px] shrink-0 text-ink-muted" />
  <p class="min-w-0 flex-1 text-[15px] text-ink-soft">Declared in <span class="font-mono text-[14px] text-ink">{file}</span></p>
  {#if session.can("apps")}<a href="/dashboard/apps/{appId}/settings" class="button button-sm button-quiet">Manage here instead</a>{/if}
</div>
