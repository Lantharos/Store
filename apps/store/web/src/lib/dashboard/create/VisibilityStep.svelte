<script lang="ts">
  import Eye from "@lucide/svelte/icons/eye"
  import Link from "@lucide/svelte/icons/link"
  import type { Visibility } from "@schelf/protocol"
  import Choice from "../../ui/fields/Choice.svelte"

  let { visibility = $bindable() }: { visibility: Visibility } = $props()
</script>

<Choice
  label="Who finds it"
  bind:value={visibility}
  options={[
    {
      value: "listed",
      title: "Listed",
      text: "In the store and on Luft. A person reviews every release.",
      icon: Eye,
    },
    {
      value: "unlisted",
      title: "Unlisted",
      text: "Only people with the link find it",
      icon: Link,
    },
  ]}
/>
