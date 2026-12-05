<script lang="ts">
  import BadgeCheck from "@lucide/svelte/icons/badge-check"
  import Flag from "@lucide/svelte/icons/flag"
  import type { Installs, ProjectFile, ProjectSummary, ProjectTool, System } from "@schelf/protocol"
  import { date } from "../../format.ts"
  import { channelName, pickArtifact } from "../../system/artifacts.ts"
  import Segmented from "../../ui/fields/Segmented.svelte"
  import AppIcon from "../apps/AppIcon.svelte"
  import ExtensionArt from "../apps/ExtensionArt.svelte"
  import { categoryHref, categoryLabel, primaryCategory } from "../categories.ts"
  import ExtensionPermissions from "./access/ExtensionPermissions.svelte"
  import type { ExtensionGrant } from "./access/extension.ts"
  import Permissions from "./access/Permissions.svelte"
  import Privacy from "./access/Privacy.svelte"
  import Download from "./download/Download.svelte"
  import InvitedChannels from "./download/InvitedChannels.svelte"
  import OtherSystems from "./download/OtherSystems.svelte"
  import Tools from "./download/Tools.svelte"
  import Facts from "./Facts.svelte"
  import type { ShownApp } from "./load.ts"
  import Screenshots from "./media/Screenshots.svelte"
  import Releases from "./Releases.svelte"

  let {
    app,
    installs,
    description,
    releases,
    system,
    extensionAccess,
    project,
    hasApp,
    parts,
    inviteOnly,
    tools,
  }: {
    app: ShownApp
    project: ProjectSummary
    hasApp: boolean
    parts: ProjectFile[]
    inviteOnly: string[]
    tools: ProjectTool[]
    installs: Installs
    description: string
    releases: { version: string; published: string; notes: string }[]
    system: System
    extensionAccess: ExtensionGrant[] | null
  } = $props()

  const panel = $props.id()
  const listing = $derived(app.listing.en!)
  let picked = $state<string | null>(null)
  const latest = $derived(app.releases.find((release) => release.channel === picked) ?? app.releases[0])
  const channels = $derived(
    app.releases.map((release) => ({ value: release.channel, label: channelName(release.channel) })),
  )
  const hosted = $derived(app.format === "files")
  const note = $derived(
    latest?.provenance.origin === "github-actions"
      ? "Every file is built on GitHub Actions and checked by Schelf."
      : "Every file was uploaded by the developer and checked by Schelf.",
  )
  const extension = $derived(app.kind === "extension")
  const primary = $derived(primaryCategory(app.categories))
  const artifacts = $derived(latest?.artifacts ?? [])
  const unavailable = $derived(
    !hasApp || (!extension && system.os !== "luft" && !pickArtifact(artifacts, system)),
  )
  let others = $state(false)
</script>

<article class="page">
  <header class="enter mt-6 flex flex-col gap-6 sm:mt-10 sm:flex-row sm:items-center sm:gap-7">
    <div class="flex items-center gap-5 sm:contents">
      {#if extension}
        <ExtensionArt art={app.screenshots[0]?.url ?? null} icon={app.icon} name={listing.name} width={256} eager class="h-20 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] sm:h-32" />
      {:else}
        <AppIcon src={app.icon} name={listing.name} eager class="size-20 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] sm:size-32" />
      {/if}
      <div class="min-w-0 flex-1">
        <h1 class="text-[32px] leading-none font-semibold tracking-[-0.03em] sm:text-[44px]">{listing.name}</h1>
        <p class="mt-2 text-ink-soft sm:mt-3 sm:text-lg">{listing.summary}</p>
        <p class="mt-1.5 text-[15px] text-ink-muted">
          <a href="/publishers/{app.publisher.slug}" class="inline-flex items-center gap-1 align-bottom hover:text-ink">
            {app.publisher.name}{#if app.publisher.verified}<BadgeCheck class="size-4 text-accent" aria-label="Verified publisher" />{/if}
          </a>
          {#if primary}
            · <a href={extension ? "/extensions" : categoryHref(primary)} class="hover:text-ink">{categoryLabel(primary)}</a>
          {/if}
          · {app.distribution === "open" && app.licence ? "Free and open source" : "Closed source"}
        </p>
      </div>
    </div>
    {#if latest && !hasApp}
      <p class="text-[15px] text-ink-soft sm:text-right">{latest.version} · {date(latest.published)}</p>
    {:else if latest}
      <div class="flex flex-col gap-3 sm:items-end">
        {#if channels.length > 1}
          <Segmented label="Channel" size="sm" options={channels} value={latest.channel} onchange={(channel) => (picked = channel)} />
        {:else if latest.channel !== "stable"}
          <p class="text-[13px] text-ink-muted sm:text-right">{channelName(latest.channel)} only</p>
        {/if}
        <Download
        downloads={project.downloads}
        version={latest.version}
        channel={latest.channel}
        id={app.id}
        {extension}
        {artifacts}
        {system}
        {panel}
        inSchelf={project.listed && !hosted}
        bind:others
        />
      </div>
    {:else}
      <p class="font-medium sm:text-right">Coming soon</p>
    {/if}
  </header>

  {#if latest && tools.length}
    <Tools {tools} publisher={app.publisher} />
  {/if}

  {#if latest && !extension}
    <OtherSystems {artifacts} {parts} downloads={project.downloads} version={latest.version} channel={latest.channel} open={others || unavailable} id={panel} {note} />
  {/if}

  {#if inviteOnly.length}
    <InvitedChannels {project} />
  {/if}

  {#if app.screenshots.length}
    <div class="mt-10">
      <Screenshots screenshots={app.screenshots} name={listing.name} />
    </div>
  {/if}

  <div class="mt-6 grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16">
    <div class="min-w-0">
      {#if description}
        <div class="prose prose-compact max-w-[42rem]">{@html description}</div>
      {/if}
      <Releases {releases} />
    </div>

    <aside class="space-y-8">
      {#if extensionAccess}
        <ExtensionPermissions grants={extensionAccess} />
      {:else if latest && !hosted}
        <Permissions permissions={latest.permissions} />
      {/if}
      {#if app.privacy}
        <Privacy privacy={app.privacy} />
      {/if}
      <Facts {app} {installs} />
      <a href="/report/{app.id}" class="inline-flex items-center gap-2 text-[13px] text-ink-muted hover:text-ink">
        <Flag class="size-3.5" />
        Report a problem with this {extension ? "extension" : "app"}
      </a>
    </aside>
  </div>
</article>

