<script lang="ts">
  import { imageUrls } from '../lib/images.svelte';
  import type { Arena } from '../lib/types';

  // Photo of an arena, or a placeholder with its initials.
  let { arena, size = 48 }: { arena: Arena | undefined; size?: number } = $props();

  const url = $derived(arena ? imageUrls.get(arena.id) : undefined);
  const initials = $derived(
    arena ? arena.name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase() : '',
  );
</script>

<span class="img" class:placeholder={!url} style="--size: {size}px" aria-hidden="true">
  {#if url}
    <img src={url} alt="" draggable="false" />
  {:else}
    <span class="icon">◎</span>
    {#if initials && size >= 40}<span class="short">{initials}</span>{/if}
  {/if}
</span>

<style>
  .img {
    width: var(--size);
    height: var(--size);
    flex: 0 0 var(--size);
    border-radius: 50%;
    overflow: hidden;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: var(--bg);
    border: 1px solid var(--border);
    line-height: 1;
  }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .icon, .short { flex-shrink: 0; }
  .icon { font-size: calc(var(--size) * .4); color: var(--good); opacity: .7; }
  .short {
    font-size: calc(var(--size) * .18);
    line-height: 1.1;
    font-weight: 700;
    color: var(--muted);
    margin-top: calc(var(--size) * .04);
  }
</style>
