<script lang="ts">
  import { PART_TYPES, type Selection } from '../lib/combo';
  import { parts } from '../lib/data';
  import PartImage from './PartImage.svelte';

  // The three part pictures of a combo side by side. Saved combos have no ratchet
  // variant; while crafting the chosen variant can be passed to show its photo.
  let { sel, size = 28, ratchetVariant = null }: { sel: Selection; size?: number; ratchetVariant?: string | null } =
    $props();

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
</script>

<span class="thumbs" aria-hidden="true">
  {#each PART_TYPES as t (t)}
    <PartImage
      part={sel[t] ? byId.get(sel[t]!) : undefined}
      type={t}
      {size}
      variant={t === 'ratchet' ? ratchetVariant : null}
    />
  {/each}
</span>

<style>
  .thumbs { display: inline-flex; gap: 2px; flex: 0 0 auto; }
</style>
