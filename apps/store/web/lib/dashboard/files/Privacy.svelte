<script lang="ts">
  import { AI_WORDS, type AppSettings, adsWords, TELEMETRY_WORDS } from "@schelf/protocol"
  import Group from "../../ui/group/Group.svelte"
  import Row from "../../ui/group/Row.svelte"

  let { settings }: { settings: AppSettings } = $props()
  const privacy = $derived(settings.app.privacy)
</script>

<Group title="Privacy" rows>
  {#if privacy}
    <Row title={TELEMETRY_WORDS[privacy.telemetry]} />
    <Row title={adsWords(privacy.ads)} />
    <Row title={AI_WORDS[privacy.ai]} />
  {:else}
    <Row title="Not declared" description="Declare it under privacy in schelf.toml" />
  {/if}
</Group>
