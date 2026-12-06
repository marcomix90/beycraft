<script lang="ts">
  import { imageUrls } from '../lib/images.svelte';
  import type { Part, PartType } from '../lib/types';

  let { part, type, size = 48 }: {
    part: Part | undefined;
    /** Used for the placeholder when no part is selected. */
    type?: PartType;
    size?: number;
  } = $props();

  const ICON: Record<PartType, string> = { blade: '✦', ratchet: '⚙', bit: '▼' };
  const url = $derived(part ? imageUrls.get(part.id) : undefined);
  const kind = $derived(part?.type ?? type ?? 'blade');
  // Placeholder text: bit abbreviation, ratchet number or blade initials.
  const short = $derived.by(() => {
    if (!part) return '';
    if (part.type === 'bit') return part.abbr ?? part.name.slice(0, 2);
    if (part.type === 'ratchet') return part.name;
    return part.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3);
  });
</script>

<span class="img {kind}" class:placeholder={!url} style="--size: {size}px" aria-hidden="true">
  {#if url}
    <img src={url} alt="" draggable="false" />
  {:else}
    <span class="icon">{ICON[kind]}</span>
    {#if short && size >= 40}<span class="short">{short}</span>{/if}
  {/if}
</span>

<style>
  .img {
    width: var(--size);
    height: var(--size);
    flex: 0 0 var(--size);
    border-radius: calc(var(--size) * .22);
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
  .icon { font-size: calc(var(--size) * .36); opacity: .55; }
  .icon, .short { flex-shrink: 0; }
  .short {
    font-size: calc(var(--size) * .2);
    line-height: 1.1;
    font-weight: 700;
    color: var(--muted);
    margin-top: calc(var(--size) * .06);
    max-width: 90%;
    overflow: hidden;
    white-space: nowrap;
  }
  .placeholder.blade .icon { color: var(--accent); }
  .placeholder.ratchet .icon { color: var(--accent-2); }
  .placeholder.bit .icon { color: var(--cyan); }
</style>
