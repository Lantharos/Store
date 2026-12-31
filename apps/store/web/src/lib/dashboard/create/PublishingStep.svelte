<script lang="ts">
  import ChevronDown from "@lucide/svelte/icons/chevron-down"
  import Terminal from "@lucide/svelte/icons/terminal"
  import Upload from "@lucide/svelte/icons/upload"
  import Choice from "../../ui/fields/Choice.svelte"
  import Field from "../../ui/fields/Field.svelte"
  import GitHubMark from "../../ui/GitHubMark.svelte"
  import type { Draft } from "./draft.svelte.ts"

  let { draft }: { draft: Draft } = $props()
  const fields = $derived(draft.fields)
  const kind = $derived(draft.kind!)
  let more = $state(false)
</script>

<div class="space-y-6">
  <Choice
    label="How releases arrive"
    bind:value={fields.publishing}
    options={[
      {
        value: "github",
        title: "From GitHub Actions",
        text: "Publishing a GitHub release sends it to Schelf",
        icon: GitHubMark,
      },
      {
        value: "hand",
        title: kind.uploads ? "Upload it yourself" : "From your computer",
        text: kind.uploads ? "Upload the files here or with schelf publish" : "Send each release with schelf publish",
        icon: kind.uploads ? Upload : Terminal,
      },
    ]}
  />

  {#if fields.publishing === "github"}
    <Field label="GitHub repository" hint="owner/name">
      <input class="field" bind:value={fields.repository} placeholder="lantharos/raffi" autocomplete="off" spellcheck="false" />
    </Field>
    <div>
      <button type="button" class="flex items-center gap-1.5 text-[15px] text-ink-soft hover:text-ink" aria-expanded={more} onclick={() => (more = !more)}>
        Workflow and environment
        <ChevronDown class="size-4 transition-transform {more ? 'rotate-180' : ''}" />
      </button>
      {#if more}
        <div class="mt-4 space-y-6">
          <Field label="Workflow file">
            <input class="field font-mono text-[14px]" bind:value={fields.workflow} spellcheck="false" />
          </Field>
          <Field label="Environment" note="Optional">
            <input class="field" bind:value={fields.environment} placeholder="release" spellcheck="false" />
          </Field>
        </div>
      {/if}
    </div>
  {/if}
</div>
