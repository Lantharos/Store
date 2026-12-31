<script lang="ts">
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right"
  import Download from "@lucide/svelte/icons/download"
  import type { Artifact, ProjectFile, Provenance } from "@schelf/protocol"
  import CopyButton from "../../../code/CopyButton.svelte"
  import { bytes } from "../../../format.ts"
  import { downloadHref, fileExtension, groupByPlatform, KIND_NAMES } from "../../../system/artifacts.ts"

  let {
    artifacts,
    parts,
    open,
    id,
    provenance,
    downloads,
    version,
    channel,
  }: {
    artifacts: Artifact[]
    parts: ProjectFile[]
    open: boolean
    id: string
    provenance: Provenance
    downloads: string | null
    version: string
    channel: string
  } = $props()
  const groups = $derived([...groupByPlatform(artifacts), ...groupByPlatform(parts)])
</script>

<div {id} class="disclosure grid {open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}" inert={!open}>
  <div class="min-h-0 overflow-hidden">
    <div class="mt-8 grid gap-x-12 gap-y-7 sm:grid-cols-2">
      {#each groups as group (group.key)}
        <section>
          <h3 class="px-3 font-medium">{group.name}</h3>
          <ul class="mt-1.5">
            {#each group.files as file (file.url)}
              {const name = $derived(KIND_NAMES[file.kind])}
              {const extension = $derived(fileExtension(file.url))}
              <li class="group flex items-center gap-1 rounded-xl pr-1.5 transition-colors hover:bg-well">
                <a href={downloadHref(file, downloads, version, "link" in file ? undefined : channel)} download class="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 pl-3 text-[15px]">
                  <span class="truncate">{name}</span>
                  {#if extension && extension.slice(1).toLowerCase() !== name.toLowerCase()}
                    <span class="shrink-0 font-mono text-[12px] text-ink-muted">{extension}</span>
                  {/if}
                  <span class="ml-auto shrink-0 text-[13px] text-ink-muted tabular">{bytes(file.size)}</span>
                  <Download class="size-4 shrink-0 text-ink-muted transition-colors group-hover:text-ink" />
                </a>
                <CopyButton text={file.sha256} label="Copy SHA-256" compact class="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100" />
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>
    {#if provenance.run}
      <a href={provenance.run} class="mt-4 inline-flex items-center gap-1 px-3 text-[13px] text-ink-muted hover:text-ink" rel="nofollow">
        Built on GitHub Actions
        <ArrowUpRight class="size-3.5" />
      </a>
    {:else}
      <p class="mt-4 px-3 text-[13px] text-ink-muted">Uploaded by the developer</p>
    {/if}
  </div>
</div>

<style>
  .disclosure {
    transition: grid-template-rows var(--spring-smooth-duration) var(--spring-smooth);
  }
</style>
