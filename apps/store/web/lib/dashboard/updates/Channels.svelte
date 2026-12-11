<script lang="ts">
  import type { AppSettings, Channel } from "@schelf/protocol"
  import { plural } from "../../format.ts"
  import Select from "../../ui/fields/Select.svelte"
  import Switch from "../../ui/fields/Switch.svelte"
  import Group from "../../ui/group/Group.svelte"
  import Row from "../../ui/group/Row.svelte"
  import Confirm from "../../ui/overlay/Confirm.svelte"
  import { attempt } from "../../ui/overlay/task.svelte.ts"
  import { api } from "../api/client.ts"
  import { endpoints } from "../api/endpoints.ts"
  import { session } from "../api/session.svelte.ts"
  import { schelfFile } from "../files/files.ts"
  import ChannelPeople from "./ChannelPeople.svelte"
  import DeleteChannel from "./DeleteChannel.svelte"
  import EndChannel from "./EndChannel.svelte"

  let { settings = $bindable() }: { settings: AppSettings } = $props()

  const KEEP = [
    { value: "all", label: "Keep every release" },
    ...[3, 5, 10, 20, 50].map((count) => ({ value: String(count), label: `Keep the last ${count}` })),
  ]

  const file = $derived(schelfFile(settings))
  let ending = $state<Channel>()
  let endOpen = $state(false)
  let reopening = $state<Channel>()
  let reopenOpen = $state(false)
  let deleting = $state<Channel>()
  let deleteOpen = $state(false)
  let people = $state<string>()
  let peopleOpen = $state(false)

  function end(channel: Channel) {
    ending = channel
    endOpen = true
  }

  function askToReopen(channel: Channel) {
    reopening = channel
    reopenOpen = true
  }

  function askToDelete(channel: Channel) {
    deleting = channel
    deleteOpen = true
  }

  async function reopen() {
    settings = await api.post<AppSettings>(endpoints.reopenChannel(settings.app.id, reopening!.name))
  }

  const describe = (channel: Channel) =>
    [
      channel.ended_into ? `Ended, people on it follow ${channel.ended_into}.` : null,
      channel.invite_only ? "Only invited people." : null,
      plural(channel.releases, "release"),
    ]
      .filter(Boolean)
      .join(" ")

  const change = (channel: string, changes: { keep?: number | null; gradual?: boolean }) =>
    attempt(async () => {
      settings = await api.patch<AppSettings>(endpoints.channel(settings.app.id, channel), changes)
    })
</script>

<Group title="Channels" rows>
  {#each settings.channels as channel (channel.name)}
    <Row title={channel.name} description={describe(channel)}>
      {#if file}
        <span class="text-[15px] text-ink-soft">{channel.gradual ? "Step by step" : "Everyone at once"}{#if channel.name !== "stable"}, {channel.keep === null ? "keeps all" : `keeps ${channel.keep}`}{/if}</span>
      {:else}
        {#if !channel.ended_into}
          <label class="flex items-center gap-3 text-[15px] text-ink-soft">
            Step by step
            <Switch label="Roll out {channel.name} releases step by step" checked={channel.gradual} onchange={(gradual) => change(channel.name, { gradual })} />
          </label>
        {/if}
        {#if channel.name !== "stable"}
          <div class="w-56">
            <Select label="How many {channel.name} releases to keep" value={channel.keep === null ? "all" : String(channel.keep)} options={KEEP} onchange={(value) => change(channel.name, { keep: value === "all" ? null : Number(value) })} />
          </div>
        {/if}
      {/if}
      {#snippet below()}
        {@const manage = channel.name !== "stable" && session.can("releases") && !file}
        {@const remove = channel.name !== "stable" && session.can("apps")}
        {#if (channel.invite_only && session.can("apps")) || manage || remove}
          <div class="flex justify-end gap-2">
            {#if channel.invite_only && session.can("apps")}
              <button type="button" class="button button-sm button-quiet" onclick={() => ((people = channel.name), (peopleOpen = true))}>People</button>
            {/if}
            {#if manage && channel.ended_into}
              <button type="button" class="button button-sm button-quiet" onclick={() => askToReopen(channel)}>Reopen</button>
            {:else if manage}
              <button type="button" class="button button-sm button-quiet" onclick={() => end(channel)}>End channel</button>
            {/if}
            {#if remove}
              <button type="button" class="button button-sm button-quiet" onclick={() => askToDelete(channel)}>Delete</button>
            {/if}
          </div>
        {/if}
      {/snippet}
    </Row>
  {/each}
</Group>

{#if people}{#key people}<ChannelPeople bind:open={peopleOpen} appId={settings.app.id} channel={people} />{/key}{/if}

{#if ending}{#key ending.name}<EndChannel bind:open={endOpen} channel={ending} bind:settings />{/key}{/if}

{#if deleting}{#key deleting.name}<DeleteChannel bind:open={deleteOpen} channel={deleting} bind:settings />{/key}{/if}

<Confirm bind:open={reopenOpen} title="Reopen {reopening?.name}?" confirm="Reopen" onconfirm={reopen}>
  People who were moved off {reopening?.name} come back on their next update check, and you can publish to it again.
  {#if settings.app.updater === "electron"}Apps set to this channel with electron-updater accept a lower version from it, so have a newer {reopening?.name} release ready.{/if}
</Confirm>
