<script lang="ts">
  import type { AppSettings } from "@schelf/protocol"
  import CodeBlock from "../../code/CodeBlock.svelte"
  import SetupFiles from "./SetupFiles.svelte"

  let { settings }: { settings: AppSettings } = $props()
  const app = $derived(settings.app)
  const fromGitHub = $derived(settings.trusted_publishers.length > 0)
  const files = $derived(app.kind === "extension" ? "dist/*.tar.zst" : "dist/*")
  let showFiles = $state(false)
</script>

{#if fromGitHub}
  <CodeBlock lang="sh" code={"bunx schelf init\ngh release create v1.0.0 --generate-notes"} />
  <button type="button" class="mt-4 px-1 text-[15px] text-ink-soft hover:text-ink" aria-expanded={showFiles} onclick={() => (showFiles = !showFiles)}>
    {showFiles ? "Hide the files" : "Show the files it writes"}
  </button>
  {#if showFiles}<div class="mt-4"><SetupFiles setup={settings.setup} /></div>{/if}
{:else}
  {#if app.kind !== "extension"}
    <a href="/dashboard/apps/{app.id}/upload" class="button button-primary mb-6">Upload the first release</a>
  {/if}
  <CodeBlock lang="sh" code={`bunx schelf init\nSCHELF_TOKEN=… bunx schelf publish --tag v1.0.0 ${files}`} />
{/if}
