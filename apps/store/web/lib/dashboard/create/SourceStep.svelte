<script lang="ts">
  import Code from "@lucide/svelte/icons/code"
  import Lock from "@lucide/svelte/icons/lock"
  import Choice from "../../ui/fields/Choice.svelte"
  import Field from "../../ui/fields/Field.svelte"
  import type { Draft } from "./draft.svelte.ts"

  let { draft }: { draft: Draft } = $props()
  const fields = $derived(draft.fields)
</script>

<div class="space-y-6">
  <Choice
    label="Source"
    bind:value={fields.distribution}
    options={[
      {
        value: "open",
        title: "Open source",
        text: "Releases are checked against the source",
        icon: Code,
      },
      {
        value: "proprietary",
        title: "Closed source",
        text: "Releases are checked as builds",
        icon: Lock,
      },
    ]}
  />
  {#if fields.distribution === "open"}
    <Field label="Licence" note="Optional" hint="An SPDX id, like MIT">
      <input class="field" bind:value={fields.licence} placeholder="MIT" spellcheck="false" autocomplete="off" />
    </Field>
  {/if}
</div>
