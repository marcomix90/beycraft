<script lang="ts">
  import { PART_LABEL, PART_TYPES } from '../lib/combo';
  import { slug } from '../lib/catalog';
  import { combos, parts } from '../lib/data';
  import { db } from '../lib/db';
  import type { Part, PartType } from '../lib/types';

  let tab = $state<PartType>('blade');
  let search = $state('');
  let ownedOnly = $state(false);
  let newName = $state('');
  let newAbbr = $state('');
  let error = $state('');

  const all = $derived($parts ?? []);
  const visible = $derived(
    all
      .filter((p) => p.type === tab)
      .filter((p) => !ownedOnly || p.owned > 0)
      .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => Number(b.owned > 0) - Number(a.owned > 0) || a.name.localeCompare(b.name)),
  );
  const ownedByType = $derived(
    Object.fromEntries(PART_TYPES.map((t) => [t, all.filter((p) => p.type === t && p.owned > 0).length])),
  );

  const setOwned = (p: Part, owned: number) => db.parts.update(p.id, { owned: Math.max(0, owned) });

  async function addCustom(e: SubmitEvent) {
    e.preventDefault();
    error = '';
    const name = newName.trim();
    if (!name) return;
    if (all.some((p) => p.type === tab && p.name.toLowerCase() === name.toLowerCase())) {
      error = 'Dieses Teil gibt es schon.';
      return;
    }
    await db.parts.add({
      id: `${tab}:custom-${slug(name)}-${Date.now().toString(36)}`,
      type: tab,
      name,
      abbr: tab === 'bit' ? newAbbr.trim() || undefined : undefined,
      owned: 1,
      custom: true,
    });
    newName = '';
    newAbbr = '';
  }

  async function removeCustom(p: Part) {
    const used = ($combos ?? []).some((c) => [c.bladeId, c.ratchetId, c.bitId].includes(p.id));
    if (used) {
      alert('Dieses Teil wird in einem gespeicherten Bey verwendet. Lösche zuerst den Bey.');
      return;
    }
    if (confirm(`„${p.name}“ löschen?`)) await db.parts.delete(p.id);
  }
</script>

<h1>Sammlung</h1>
<p class="muted small">Markiere die Teile, die ihr besitzt. Craft und Zufall nutzen dann nur diese.</p>

<div class="segmented">
  {#each PART_TYPES as t (t)}
    <button class:active={tab === t} onclick={() => (tab = t)}>
      {PART_LABEL[t]} <span class="badge">{ownedByType[t] ?? 0}</span>
    </button>
  {/each}
</div>

<div class="spacer"></div>

<section class="card">
  <div class="row">
    <input class="grow" type="search" placeholder="Suchen…" bind:value={search} />
  </div>
  <label class="check small" style="margin-top: .6rem">
    <input type="checkbox" bind:checked={ownedOnly} /> Nur eigene anzeigen
  </label>

  {#if visible.length === 0}
    <p class="empty">Nichts gefunden.</p>
  {:else}
    <ul class="list">
      {#each visible as p (p.id)}
        <li class:owned={p.owned > 0}>
          <label class="check grow">
            <input type="checkbox" checked={p.owned > 0} onchange={(e) => setOwned(p, e.currentTarget.checked ? 1 : 0)} />
            <span>
              {p.name}
              {#if p.abbr}<span class="muted small">({p.abbr})</span>{/if}
              {#if p.custom}<span class="badge">eigenes</span>{/if}
            </span>
          </label>
          {#if p.owned > 0}
            <div class="stepper" aria-label="Anzahl">
              <button class="icon" onclick={() => setOwned(p, p.owned - 1)} aria-label="weniger">−</button>
              <span>{p.owned}×</span>
              <button class="icon" onclick={() => setOwned(p, p.owned + 1)} aria-label="mehr">+</button>
            </div>
          {/if}
          {#if p.custom}
            <button class="icon ghost" title="Löschen" onclick={() => removeCustom(p)}>🗑️</button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="card">
  <h2>{PART_LABEL[tab]} fehlt? Selbst hinzufügen</h2>
  <form class="row wrap" onsubmit={addCustom}>
    <input style="flex: 1 1 12rem" placeholder={tab === 'ratchet' ? 'z. B. 1-50' : 'Name'} bind:value={newName} maxlength="40" required aria-label="Name" />
    {#if tab === 'bit'}
      <input style="flex: 0 0 6rem" placeholder="Kürzel" bind:value={newAbbr} maxlength="4" aria-label="Kürzel" />
    {/if}
    <button type="submit" class="grow">➕ Hinzufügen</button>
  </form>
  {#if error}<p class="small" style="color: #ff8fa3; margin: .5rem 0 0">{error}</p>{/if}
</section>

<style>
  li.owned { color: var(--text); }
  li:not(.owned) { color: var(--muted); }
  .stepper { display: flex; align-items: center; gap: .3rem; }
  .stepper span { min-width: 2rem; text-align: center; font-variant-numeric: tabular-nums; }
  .stepper .icon { padding: .2rem .5rem; min-width: 2rem; }
  li .icon.ghost { border: none; }
  .segmented .badge { margin-left: .2rem; }
</style>
