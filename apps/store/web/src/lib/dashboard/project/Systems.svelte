<script lang="ts">
  import type { AppSettings } from "@schelf/protocol"
  import { PLATFORM_NAMES } from "../../system/artifacts.ts"
  import Group from "../../ui/group/Group.svelte"
  import Row from "../../ui/group/Row.svelte"

  let { settings }: { settings: AppSettings } = $props()
  const app = $derived(settings.app)
  const parts = $derived(Object.entries(app.parts))
  const names = (platforms: string[]) =>
    platforms.map((platform) => PLATFORM_NAMES[platform as keyof typeof PLATFORM_NAMES]).join(", ")
</script>

{#if app.platforms || parts.length}
  <Group title="Systems" rows>
    <Row
      title={app.tool ? `The tool ${app.tool}` : app.platforms ? "The app" : "Only named parts"}
      description={app.platforms ? names(app.platforms) : "Just the parts' downloads"}
    />
    {#each parts as [name, part] (name)}
      <Row title={part.tool ? `${name}, the tool ${part.tool}` : name} description={names(part.platforms)} />
    {/each}
  </Group>
{/if}
