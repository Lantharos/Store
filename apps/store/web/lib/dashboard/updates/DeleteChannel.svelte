<script lang="ts">
  import type { AppSettings, Channel } from "@schelf/protocol"
  import { plural } from "../../format.ts"
  import Confirm from "../../ui/overlay/Confirm.svelte"
  import { api } from "../api/client.ts"
  import { endpoints } from "../api/endpoints.ts"

  let {
    open = $bindable(false),
    channel,
    settings = $bindable(),
  }: { open?: boolean; channel: Channel; settings: AppSettings } = $props()

  const following = $derived(settings.channels.find((each) => each.ended_into === channel.name))
  let typed = $state("")

  async function remove() {
    settings = await api.delete<AppSettings>(endpoints.channel(settings.app.id, channel.name))
  }
</script>

<Confirm bind:open title="Delete {channel.name}?" confirm="Delete {channel.name}" danger ready={!following && typed === channel.name} onconfirm={remove}>
  {#if following}
    <p>{following.name} ended into {channel.name}. Reopen {following.name} or end it into another channel first.</p>
  {:else}
    <p>
      {#if channel.releases}Its {plural(channel.releases, "release")} and their files go with it, and its{:else}Its{/if} links stop working. This can't be undone.
    </p>
    <p class="mt-5">Type its name to confirm.</p>
    <input bind:value={typed} class="field mt-3" placeholder={channel.name} aria-label="The channel's name" autocomplete="off" />
  {/if}
</Confirm>
