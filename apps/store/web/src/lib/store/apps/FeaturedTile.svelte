<script lang="ts">
  import type { CatalogEntry, Screenshot } from "@schelf/protocol"
  import { appHref } from "../links.ts"
  import AppIcon from "./AppIcon.svelte"
  import { thumbnail, thumbnailSet } from "./thumbnail.ts"
  import { tileStyle } from "./tile.ts"

  let {
    app,
    brand,
    blurb,
    screenshot,
    video,
    large = false,
    order = 0,
  }: {
    app: CatalogEntry
    brand: string | null
    blurb: string | null
    screenshot: Screenshot | null
    video: string | null
    large?: boolean
    order?: number
  } = $props()

  function playWhenSeen(player: HTMLVideoElement) {
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry!.isIntersecting && !still.matches) void player.play()
      else player.pause()
    })
    watcher.observe(player)
    return () => watcher.disconnect()
  }

  const shot = $derived.by(() => {
    if (!screenshot) return null
    const width = large ? 720 : 480
    return { url: screenshot.url, width, height: Math.round((width * screenshot.height) / screenshot.width) }
  })
</script>

<a
  href={appHref(app)}
  style={tileStyle(brand)}
  style:--order={order}
  class="tile enter group relative flex flex-col overflow-hidden rounded-tile bg-(--tile) text-(--tile-ink) {large
    ? 'min-h-[22rem] p-6 pb-0 sm:p-9 sm:pb-0'
    : screenshot || video
      ? 'p-6 pb-0 sm:p-7 sm:pb-0 lg:[contain:size]'
      : 'p-6 sm:p-7'}"
>
  <div class="flex items-start gap-4">
    <AppIcon src={app.icon} name={app.name} eager class={large ? "size-14" : "size-12"} />
    <div class="min-w-0 flex-1">
      <h2 class="font-semibold leading-tight tracking-[-0.02em] {large ? 'text-[28px]' : 'text-xl'}">{app.name}</h2>
      <p class="mt-1 text-(--tile-soft) {large ? '' : 'text-[15px]'}">{app.summary}</p>
    </div>
    {#if Object.keys(app.platforms).length}
      <span class="button shrink-0 bg-(--tile-button) text-(--tile-button-ink) {large ? '' : 'button-sm'}">Get</span>
    {/if}
  </div>
  {#if video}
    <video
      {@attach playWhenSeen}
      src={video}
      poster={shot ? thumbnail(shot.url, shot.width, shot.height) : undefined}
      muted
      loop
      playsinline
      preload="metadata"
      class="shot aspect-[16/10] w-full translate-y-3 rounded-b-none object-cover {large ? 'mt-8' : 'mt-6'}"
    ></video>
  {:else if shot}
    <img
      src={thumbnail(shot.url, shot.width, shot.height)}
      srcset={thumbnailSet(shot.url, shot.width, shot.height)}
      width={shot.width}
      height={shot.height}
      alt=""
      loading="eager"
      fetchpriority={large ? "high" : "auto"}
      class="shot w-full translate-y-3 rounded-b-none transition-transform duration-(--spring-smooth-duration) ease-(--spring-smooth) group-hover:translate-y-1 {large ? 'mt-8' : 'mt-6'}"
    />
  {:else if blurb}
    <p class="mt-auto max-w-sm pt-6 text-[15px] leading-relaxed text-(--tile-soft)">{blurb}</p>
  {/if}
</a>

<style>
  .tile {
    transition: transform var(--spring-smooth-duration) var(--spring-smooth);
  }

  .tile:active {
    transform: scale(0.99);
  }
</style>
