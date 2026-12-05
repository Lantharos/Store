<script lang="ts">
  import CopyButton from "../../code/CopyButton.svelte"
  import Segmented from "../../ui/fields/Segmented.svelte"
  import { AGENT_PROMPTS, type AgentGoal, SKILL_COMMAND } from "./agent.ts"

  let { onmanual }: { onmanual: () => void } = $props()
  let goal = $state<AgentGoal>("store")
  const prompt = $derived(AGENT_PROMPTS[goal].text)
</script>

<div class="space-y-4">
  <Segmented bind:value={goal} label="What it's for" size="sm" options={Object.entries(AGENT_PROMPTS).map(([value, entry]) => ({ value: value as AgentGoal, label: entry.label }))} />

  <section class="rounded-group bg-raised p-5 sm:p-6">
    <p class="text-[17px] leading-relaxed">
      {#each prompt.split("`") as part, index (index)}{#if index % 2}<code class="rounded-md bg-well px-1.5 py-0.5 font-mono text-[15px] whitespace-nowrap">{part}</code>{:else}{part}{/if}{/each}
    </p>
    <div class="mt-5"><CopyButton text={prompt} label="Copy prompt" primary /></div>
  </section>

  <div class="flex items-center gap-3 rounded-group bg-raised py-2.5 pr-2.5 pl-5">
    <span class="text-[15px] text-ink-muted">Skill</span>
    <code class="min-w-0 flex-1 truncate font-mono text-[14px]">{SKILL_COMMAND}</code>
    <CopyButton text={SKILL_COMMAND} label="Copy command" compact />
  </div>
</div>

<button type="button" class="mt-10 text-[15px] text-ink-soft transition-colors hover:text-ink" onclick={onmanual}>Set it up here instead</button>
