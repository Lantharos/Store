<script lang="ts">
  import type { Snippet } from "svelte"

  let {
    title,
    locked = false,
    aside,
    children,
  }: { title: string; locked?: boolean; aside?: Snippet; children: Snippet } = $props()
</script>

<section>
  <div class="mb-2.5 flex flex-wrap items-end justify-between gap-4 px-1">
    <h2 class="font-semibold">{title}</h2>
    {#if aside}{@render aside()}{/if}
  </div>
  <fieldset disabled={locked} class="min-w-0 space-y-6 rounded-group bg-raised p-5 sm:p-6">{@render children()}</fieldset>
</section>
