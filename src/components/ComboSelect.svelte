<script lang="ts">
  import { comboName, partsName, selectionOf } from '../lib/combo';
  import { combos, parts } from '../lib/data';
  import ComboThumbs from './ComboThumbs.svelte';
  import Sheet from './Sheet.svelte';

  // Bey selection with part pictures: a button that opens a picture list.
  let { value = $bindable(), label = 'Bey', emptyLabel = 'Ohne Bey', compact = false }: {
    value: string | undefined;
    label?: string;
    emptyLabel?: string;
    /** Small variant for table rows. */
    compact?: boolean;
  } = $props();

  let open = $state(false);

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
  const sorted = $derived(
    [...($combos ?? [])]
      .map((c) => ({ c, name: comboName(c, byId) }))
      .sort((x, y) => Number(y.c.favorite) - Number(x.c.favorite) || x.name.localeCompare(y.name)),
  );
  const current = $derived(sorted.find((x) => x.c.id === value));

  function pick(id: string | undefined) {
    value = id;
    open = false;
  }
</script>

<div class="field">
  {#if label}<span class="label">{label}</span>{/if}
  <button
    type="button"
    class="combo-button"
    class:compact
    onclick={() => (open = true)}
    aria-label="{label || 'Bey'}: {current?.name ?? emptyLabel}"
  >
    {#if current}
      <ComboThumbs sel={selectionOf(current.c)} size={compact ? 20 : 36} />
      <span class="name">{current.name}</span>
    {:else}
      <span class="name muted">{emptyLabel}</span>
    {/if}
    <span class="caret" aria-hidden="true">▾</span>
  </button>
</div>

<Sheet bind:open title="Bey wählen">
  {#if sorted.length === 0}
    <p class="empty">Noch keine Beys gespeichert. Baue und speichere einen unter <a href="#/craft">Craft</a>.</p>
  {/if}
  <div class="options">
    <button type="button" class="option" class:selected={!current} onclick={() => pick(undefined)}>
      <span class="name muted">{emptyLabel}</span>
    </button>
    {#each sorted as { c, name } (c.id)}
      <button type="button" class="option" class:selected={c.id === value} onclick={() => pick(c.id)}>
        <ComboThumbs sel={selectionOf(c)} size={48} />
        <span class="text">
          <span class="name">{c.favorite ? '★ ' : ''}{name}</span>
          {#if c.name}<span class="small muted">{partsName(selectionOf(c), byId)}</span>{/if}
        </span>
      </button>
    {/each}
  </div>
</Sheet>

<style>
  .label { display: block; font-size: .8rem; color: var(--muted); margin-bottom: .3rem; }
  .combo-button {
    width: 100%;
    justify-content: flex-start;
    gap: .6rem;
    background: var(--bg);
    padding: .45rem .6rem;
    min-height: 2.75rem;
    text-align: left;
  }
  .combo-button.compact { padding: .3rem .4rem; gap: .35rem; min-height: 2.6rem; }
  .combo-button .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
  }
  .combo-button.compact .name { font-size: .8rem; font-weight: 500; }
  .caret { color: var(--muted); font-size: .8rem; }
  .options { display: grid; gap: .4rem; }
  .option {
    justify-content: flex-start;
    gap: .7rem;
    padding: .5rem .6rem;
    min-height: 3.6rem;
    text-align: left;
  }
  .option.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .option .text { display: flex; flex-direction: column; min-width: 0; }
  .option .name { font-weight: 600; }
</style>
