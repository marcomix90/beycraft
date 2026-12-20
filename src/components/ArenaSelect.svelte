<script lang="ts">
  import { activeArenas } from '../lib/arena';
  import { arenas } from '../lib/data';
  import ArenaImage from './ArenaImage.svelte';
  import Sheet from './Sheet.svelte';

  // Arena selection with pictures. Archived arenas are only shown if currently selected.
  let { value = $bindable(), label = 'Arena', compact = false }: {
    value: string | undefined;
    label?: string;
    compact?: boolean;
  } = $props();

  let open = $state(false);

  const all = $derived($arenas ?? []);
  const current = $derived(all.find((a) => a.id === value));
  const options = $derived([
    ...activeArenas(all),
    ...(current?.archived ? [current] : []),
  ]);

  function pick(id: string) {
    value = id;
    open = false;
  }
</script>

<div class="field">
  {#if label}<span class="label">{label}</span>{/if}
  <button
    type="button"
    class="arena-button"
    class:compact
    onclick={() => (open = true)}
    aria-label="{label || 'Arena'}: {current?.name ?? 'wählen'}"
  >
    <ArenaImage arena={current} size={compact ? 24 : 36} />
    <span class="name">{current?.name ?? 'Arena wählen'}</span>
    <span class="caret" aria-hidden="true">▾</span>
  </button>
</div>

<Sheet bind:open title="Arena wählen">
  <div class="options">
    {#each options as a (a.id)}
      <button type="button" class="option" class:selected={a.id === value} onclick={() => pick(a.id)}>
        <ArenaImage arena={a} size={56} />
        <span class="name">{a.name}{a.archived ? ' (nicht mehr verwendet)' : ''}</span>
      </button>
    {/each}
  </div>
  <p class="small muted hint">Arenen verwaltest du unter <a href="#/collection">Sammlung → Arenen</a>.</p>
</Sheet>

<style>
  .label { display: block; font-size: .8rem; color: var(--muted); margin-bottom: .3rem; }
  .arena-button {
    width: 100%;
    justify-content: flex-start;
    gap: .6rem;
    background: var(--bg);
    padding: .45rem .6rem;
    min-height: 2.75rem;
    text-align: left;
  }
  .arena-button.compact { padding: .3rem .4rem; gap: .4rem; }
  .arena-button .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
  }
  .caret { color: var(--muted); font-size: .8rem; }
  .options { display: grid; gap: .4rem; }
  .option { justify-content: flex-start; gap: .8rem; padding: .5rem .6rem; text-align: left; }
  .option.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .option .name { font-weight: 600; }
  .hint { margin: .8rem 0 0; }
</style>
