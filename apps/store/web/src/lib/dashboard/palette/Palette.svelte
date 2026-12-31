<script lang="ts">
  import BookOpen from "@lucide/svelte/icons/book-open"
  import CornerDownLeft from "@lucide/svelte/icons/corner-down-left"
  import Search from "@lucide/svelte/icons/search"
  import { goto } from "$app/navigation"
  import { page } from "$app/state"
  import { type DocSection, hitHref, searchDocs } from "../../docs/search.ts"
  import AppIcon from "../../store/apps/AppIcon.svelte"
  import Kbd from "../../ui/Kbd.svelte"
  import Dialog from "../../ui/overlay/Dialog.svelte"
  import { type Command, dashboardCommands, rank } from "./commands.ts"

  let { open = $bindable(false) }: { open?: boolean } = $props()

  const DOC_RESULTS = 4

  let query = $state("")
  let active = $state(0)
  let list = $state<HTMLElement>()
  let docs = $state<DocSection[]>([])

  const docCommands = $derived(
    searchDocs(docs, query)
      .slice(0, DOC_RESULTS)
      .map<Command>(({ section, snippet }) => ({
        id: `doc:${section.slug}:${section.id}`,
        label: section.heading ? `${section.page}: ${section.heading}` : section.page,
        detail: snippet,
        group: "Docs",
        icon: BookOpen,
        run: () => goto(hitHref(section)),
      })),
  )
  const results = $derived([...rank(dashboardCommands(page.url.pathname), query), ...docCommands])

  async function loadDocs() {
    if (docs.length) return
    docs = await (await fetch("/docs/search.json")).json()
  }

  $effect(() => {
    if (!open) return
    query = ""
    active = 0
    void loadDocs()
  })

  $effect(() => {
    list?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" })
  })

  function run(command: Command | undefined) {
    if (!command) return
    open = false
    void command.run()
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown") active = Math.min(active + 1, results.length - 1)
    else if (event.key === "ArrowUp") active = Math.max(active - 1, 0)
    else if (event.key === "Enter") run(results[active])
    else return
    event.preventDefault()
  }
</script>

<Dialog bind:open label="Go to" class="max-w-2xl overflow-hidden">
  <label class="flex items-center gap-3 px-6">
    <Search class="size-5 text-ink-muted" />
    <input
      bind:value={query}
      oninput={() => (active = 0)}
      onkeydown={keydown}
      placeholder="Search projects, pages and docs"
      aria-label="Go to"
      role="combobox"
      aria-expanded="true"
      aria-controls="palette-results"
      aria-activedescendant="palette-{active}"
      class="h-16 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-muted"
    />
  </label>
  <div bind:this={list} id="palette-results" role="listbox" aria-label="Results" class="max-h-[min(32rem,62vh)] overflow-y-auto border-t border-hairline p-2">
    {#each results as command, index (command.id)}
      {#if index === 0 || results[index - 1]!.group !== command.group}
        <p class="px-3 pt-3 pb-1.5 text-[13px] text-ink-muted">{command.group}</p>
      {/if}
      <button
        id="palette-{index}"
        data-index={index}
        type="button"
        role="option"
        tabindex="-1"
        aria-selected={index === active}
        onpointermove={() => (active = index)}
        onclick={() => run(command)}
        class="flex w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left {index === active ? 'bg-well' : ''}"
      >
        {#if "src" in command.icon}
          <AppIcon src={command.icon.src} name={command.icon.name} class="size-8 text-[13px]" />
        {:else}
          <span class="grid size-8 shrink-0 place-items-center rounded-[22%] bg-well text-ink-soft {index === active ? 'bg-raised' : ''}"><command.icon class="size-4" /></span>
        {/if}
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[15px]">{command.label}</span>
          {#if command.detail}<span class="block truncate text-[13px] text-ink-muted">{command.detail}</span>{/if}
        </span>
        {#if command.hint}<span class="max-w-[40%] truncate font-mono text-xs text-ink-muted max-sm:hidden">{command.hint}</span>{/if}
        {#if index === active}<CornerDownLeft class="size-4 shrink-0 text-ink-muted" />{/if}
      </button>
    {:else}
      <p class="px-3 py-10 text-center text-[15px] text-ink-muted">Nothing matches “{query}”</p>
    {/each}
  </div>
  <div class="flex items-center gap-5 border-t border-hairline px-6 py-3 text-[13px] text-ink-muted max-sm:hidden">
    <span class="flex items-center gap-1.5"><Kbd keys="↑" /><Kbd keys="↓" />Move</span>
    <span class="flex items-center gap-1.5"><Kbd keys="↵" />Open</span>
    <span class="flex items-center gap-1.5"><Kbd keys="Esc" />Close</span>
  </div>
</Dialog>
