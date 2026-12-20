<script lang="ts">
  import { imageUrls } from '../lib/images.svelte';
  import type { Part, PartType } from '../lib/types';
  import { imageKeyFor } from '../lib/variants';

  let { part, type, size = 48, variant = null, badge = true }: {
    part: Part | undefined;
    /** Used for the placeholder when no part is selected. */
    type?: PartType;
    size?: number;
    /** Variant whose photo to show; without one, the part's representative photo is used. */
    variant?: string | null;
    /** Show the bit abbreviation on the photo (helps to tell similar bits apart). */
    badge?: boolean;
  } = $props();

  const ICON: Record<PartType, string> = { blade: '✦', ratchet: '⚙', bit: '▼' };
  const url = $derived(part ? imageUrls.get(imageKeyFor(part, variant, (k) => imageUrls.has(k))) : undefined);
  const kind = $derived(part?.type ?? type ?? 'blade');
  // Placeholder text: bit abbreviation, ratchet number or blade initials.
  const short = $derived.by(() => {
    if (!part) return '';
    if (part.type === 'bit') return part.abbr ?? part.name.slice(0, 2);
    if (part.type === 'ratchet') return part.name;
    return part.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3);
  });
  const showBadge = $derived(badge && !!url && part?.type === 'bit' && size >= 40 && !!short);
</script>

<span class="img {kind}" class:placeholder={!url} class:photo={!!url} style="--size: {size}px" aria-hidden="true">
  {#if url}
    <img src={url} alt="" draggable="false" />
    {#if showBadge}<span class="badge-abbr">{short}</span>{/if}
  {:else}
    <span class="icon">{ICON[kind]}</span>
    {#if short && size >= 40}<span class="short">{short}</span>{/if}
  {/if}
</span>

<style>
  .img {
    position: relative;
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
  /* Light card behind photos: dark parts on transparent wiki images stay visible. */
  .img.photo { background: #eef0f6; }
  /* The whole photo is shown (no cropping), with a little air around it. */
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    padding: 4%;
    box-sizing: border-box;
    display: block;
  }
  .badge-abbr {
    position: absolute;
    right: 3px;
    bottom: 3px;
    font-size: max(10px, calc(var(--size) * .16));
    font-weight: 800;
    line-height: 1;
    padding: .15em .35em;
    border-radius: 999px;
    background: #0f1222d9;
    color: #fff;
  }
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
