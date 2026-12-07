<script lang="ts">
  import { PART_TYPES, type Selection } from '../lib/combo';
  import { parts } from '../lib/data';
  import PartImage from './PartImage.svelte';

  // The three part pictures of a combo side by side.
  let { sel, size = 28 }: { sel: Selection; size?: number } = $props();

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
</script>

<span class="thumbs" aria-hidden="true">
  {#each PART_TYPES as t (t)}
    <PartImage part={sel[t] ? byId.get(sel[t]!) : undefined} type={t} {size} />
  {/each}
</span>

<style>
  .thumbs { display: inline-flex; gap: 2px; flex: 0 0 auto; }
</style>
