<script lang="ts" module>
  import type { Part, PartVariant } from '../lib/types';

  /** One tile: a part, or one variant of a part (e.g. "3-60 · rot"). */
  export interface PickerEntry {
    part: Part;
    variant?: PartVariant;
  }
</script>

<script lang="ts">
  import { PART_LABEL } from '../lib/combo';
  import type { PartType } from '../lib/types';
  import PartImage from './PartImage.svelte';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(), type, entries, value, variant = null, onpick }: {
    open: boolean;
    type: PartType;
    entries: PickerEntry[];
    value: string | null;
    /** Selected variant of `value` (ratchets). */
    variant?: string | null;
    onpick: (id: string, variant: string | null) => void;
  } = $props();

  let search = $state('');

  const visible = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => `${e.part.name} ${e.variant?.label ?? ''}`.toLowerCase().includes(q));
  });
  const key = (e: PickerEntry) => `${e.part.id}#${e.variant?.id ?? ''}`;
  const isSelected = (e: PickerEntry) => e.part.id === value && (!e.variant || e.variant.id === variant);

  // Fresh search each time the sheet opens.
  $effect(() => {
    if (open) search = '';
  });

  function pick(e: PickerEntry) {
    onpick(e.part.id, e.variant?.id ?? null);
    open = false;
  }
</script>

<Sheet bind:open title="{PART_LABEL[type]} wählen">
  {#if entries.length > 8}
    <input type="search" placeholder="Suchen…" bind:value={search} class="search" />
  {/if}
  {#if visible.length === 0}
    <p class="empty">
      {entries.length === 0 ? 'Keine Teile verfügbar. Markiere eigene Teile in der Sammlung.' : 'Nichts gefunden.'}
    </p>
  {:else}
    <div class="grid">
      {#each visible as e (key(e))}
        <button class="tile" class:selected={isSelected(e)} onclick={() => pick(e)}>
          <PartImage part={e.part} variant={e.variant?.id ?? null} size={84} />
          <span class="name">{e.part.name}</span>
          {#if e.variant}
            <span class="sub">{e.variant.label}</span>
          {:else if e.part.abbr}
            <span class="sub">{e.part.abbr}</span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</Sheet>

<style>
  .search { margin-bottom: .8rem; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: .5rem;
  }
  .tile {
    flex-direction: column;
    gap: .3rem;
    padding: .5rem .3rem;
    background: var(--surface-2);
    min-width: 0;
  }
  .tile.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .name {
    font-size: .8rem;
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .sub { font-size: .72rem; color: var(--muted); text-align: center; overflow-wrap: anywhere; }
</style>
