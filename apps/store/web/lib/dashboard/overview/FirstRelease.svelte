<script lang="ts">
  import type { AppSettings } from "@schelf/protocol"
  import CodeBlock from "../../code/CodeBlock.svelte"
  import SetupFiles from "./SetupFiles.svelte"

  let { settings }: { settings: AppSettings } = $props()
  const app = $derived(settings.app)
  const fromGitHub = $derived(settings.trusted_publishers.length > 0)
  const repository = $derived(settings.trusted_publishers[0]?.repository ?? app.repository)
</script>

{#if fromGitHub}
  <ol class="space-y-10">
    <li>
      <h3 class="font-semibold">Add two files to {repository}</h3>
      <div class="mt-4"><SetupFiles setup={settings.setup} /></div>
      <p class="mt-5 text-[15px] text-ink-soft">Or let the command write them:</p>
      <div class="mt-3"><CodeBlock lang="sh" code="bunx schelf init" /></div>
    </li>
    <li>
      <h3 class="font-semibold">Publish a GitHub release</h3>
      <div class="mt-4"><CodeBlock lang="sh" code="gh release create v1.0.0 --generate-notes" /></div>
    </li>
  </ol>
{:else}
  {#if app.kind !== "extension"}
    <a href="/dashboard/apps/{app.id}/upload" class="button button-primary">Upload the first release</a>
    <h3 class="mt-10 font-semibold">Or send them from a terminal</h3>
  {:else}
    <h3 class="font-semibold">Send it from a terminal</h3>
  {/if}
  <p class="mt-1 text-[15px] text-ink-soft">With a token from <a href="/dashboard/apps/{app.id}/settings" class="link">Settings</a> and this file in your project</p>
  <div class="mt-4 space-y-4">
    <CodeBlock title="schelf.toml" lang="toml" code={settings.setup.schelf_toml} />
    <CodeBlock lang="sh" code={`SCHELF_TOKEN=schelf_… bunx schelf publish --tag v1.0.0 ${app.kind === "extension" ? "dist/*.tar.zst" : "dist/*"}`} />
  </div>
{/if}
