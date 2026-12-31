<script lang="ts">
  import type { AppSettings } from "@schelf/protocol"
  import Group from "../../ui/group/Group.svelte"
  import Row from "../../ui/group/Row.svelte"
  import Confirm from "../../ui/overlay/Confirm.svelte"
  import { api } from "../api/client.ts"
  import { endpoints } from "../api/endpoints.ts"
  import { session } from "../api/session.svelte.ts"

  let { settings = $bindable() }: { settings: AppSettings } = $props()
  const config = $derived(settings.config)
  const files = $derived([config.schelf_toml, config.listing_toml].filter((file) => file !== null))
  let asking = $state(false)

  async function toggle() {
    settings = await api.put<AppSettings>(endpoints.files(settings.app.id), { ignored: !config.ignored })
    await session.refreshApps()
  }
</script>

{#if files.length}
  <Group rows>
    <Row title={config.ignored ? "Managed here" : "Managed in files"} description={config.ignored ? `Not following ${files.join(" and ")}` : files.join(" and ")}>
      {#if session.can("apps")}
        <button type="button" class="button button-sm button-quiet" onclick={() => (asking = true)}>{config.ignored ? "Use the files" : "Manage here"}</button>
      {/if}
    </Row>
  </Group>

  <Confirm
    bind:open={asking}
    title={config.ignored ? "Follow the files again?" : "Manage it here instead?"}
    confirm={config.ignored ? "Follow the files" : "Manage here"}
    onconfirm={toggle}
  >
    {config.ignored
      ? "The next schelf apply replaces what's set here."
      : "Everything becomes editable here, and schelf apply leaves the project alone until you switch back."}
  </Confirm>
{/if}
