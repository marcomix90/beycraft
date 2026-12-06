<script lang="ts">
  import { PART_LABEL } from '../lib/combo';
  import type { Part, PartType } from '../lib/types';
  import PartImage from './PartImage.svelte';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(), type, options, value, onpick }: {
    open: boolean;
    type: PartType;
    options: Part[];
    value: string | null;
    onpick: (id: string) => void;
  } = $props();

  let search = $state('');

  const visible = $derived(
    options.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase())),
  );

  // Fresh search each time the sheet opens.
  $effect(() => {
    if (open) search = '';
  });

  function pick(id: string) {
    onpick(id);
    open = false;
  }
</script>

<Sheet bind:open title="{PART_LABEL[type]} wählen">
  {#if options.length > 8}
    <input type="search" placeholder="Suchen…" bind:value={search} class="search" />
  {/if}
  {#if visible.length === 0}
    <p class="empty">
      {options.length === 0 ? 'Keine Teile verfügbar. Markiere eigene Teile in der Sammlung.' : 'Nichts gefunden.'}
    </p>
  {:else}
    <div class="grid">
      {#each visible as p (p.id)}
        <button class="tile" class:selected={p.id === value} onclick={() => pick(p.id)}>
          <PartImage part={p} size={84} />
          <span class="name">{p.name}</span>
          {#if p.abbr}<span class="abbr">{p.abbr}</span>{/if}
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
  .abbr { font-size: .7rem; color: var(--muted); }
</style>
