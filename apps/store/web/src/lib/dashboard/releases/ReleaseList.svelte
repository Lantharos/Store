<script lang="ts">
  import type { ReleaseSummary, UpdaterSwitch } from "@schelf/protocol"
  import { date } from "../../format.ts"
  import { frameworkName } from "../updates/framework.ts"
  import { RELEASE_STATUS, TONE_DOT } from "./status.ts"

  let {
    appId,
    releases,
    switches = [],
  }: { appId: string; releases: ReleaseSummary[]; switches?: UpdaterSwitch[] } = $props()
  const movedAt = $derived(
    new Map(switches.flatMap((entry) => (entry.first_release ? [[entry.first_release, entry]] : []))),
  )
</script>

<ul class="divide-y divide-hairline overflow-hidden rounded-group bg-raised">
  {#each releases as release (release.id)}
    {const status = $derived(RELEASE_STATUS[release.status])}
    {const move = $derived(movedAt.get(release.id))}
    {#if move}
      <li class="bg-well/40 px-5 py-2.5 text-[13px] text-ink-soft">Moved from {frameworkName(move.from)} to {frameworkName(move.to)} here</li>
    {/if}
    <li>
      <a href="/dashboard/apps/{appId}/releases/{encodeURIComponent(release.id)}" class="block px-5 py-3 transition-colors hover:bg-well/50">
        <span class="block truncate text-[15px] font-medium tabular" title={release.version}>{release.version}</span>
        <span class="mt-0.5 flex items-center gap-2 text-[13px] text-ink-muted">
          <span class="size-2 shrink-0 rounded-full {TONE_DOT[status.tone]}"></span>
          <span class="truncate">{[status.label, release.channel !== "stable" && release.channel, release.bridge && "bridge"].filter(Boolean).join(" · ")}</span>
          <time datetime={release.created_at} class="ml-auto shrink-0">{date(release.created_at)}</time>
        </span>
      </a>
    </li>
  {/each}
</ul>
