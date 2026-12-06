<script lang="ts">
  import { comboName } from '../lib/combo';
  import { combos, parts } from '../lib/data';

  let { value = $bindable(), label = 'Bey', emptyLabel = '– ohne Bey –' }: {
    value: string | undefined;
    label?: string;
    emptyLabel?: string;
  } = $props();

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
  const sorted = $derived(
    [...($combos ?? [])]
      .map((c) => ({ c, name: comboName(c, byId) }))
      .sort((x, y) => Number(y.c.favorite) - Number(x.c.favorite) || x.name.localeCompare(y.name)),
  );
</script>

<label class="field">
  {#if label}<span>{label}</span>{/if}
  <select
    value={value ?? ''}
    onchange={(e) => (value = e.currentTarget.value || undefined)}
  >
    <option value="">{emptyLabel}</option>
    {#each sorted as { c, name } (c.id)}
      <option value={c.id}>{c.favorite ? '★ ' : ''}{name}</option>
    {/each}
  </select>
</label>
