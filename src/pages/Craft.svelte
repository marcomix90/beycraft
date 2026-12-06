<script lang="ts" module>
  import type { PartType } from '../lib/types';
  import type { Selection } from '../lib/combo';

  // Kept at module level so the builder survives switching tabs.
  const builder = $state({
    sel: { blade: null, ratchet: null, bit: null } as Selection,
    locked: { blade: false, ratchet: false, bit: false } as Record<PartType, boolean>,
    deck: null as Selection[] | null,
  });
</script>

<script lang="ts">
  import {
    PART_LABEL, PART_TYPES, comboName, partsName, randomDeck, randomSelection, sameParts, selectionOf,
  } from '../lib/combo';
  import { combos, parts, runs } from '../lib/data';
  import { db, newId } from '../lib/db';
  import { formatTime } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import type { Combo } from '../lib/types';

  let nickname = $state('');
  let message = $state('');

  const allParts = $derived($parts ?? []);
  const byId = $derived(new Map(allParts.map((p) => [p.id, p])));
  const ownedCount = $derived(allParts.filter((p) => p.owned > 0).length);
  const pool = $derived(settings.ownedOnly ? allParts.filter((p) => p.owned > 0) : allParts);
  const options = $derived(
    Object.fromEntries(
      PART_TYPES.map((t) => [t, pool.filter((p) => p.type === t).sort((a, b) => a.name.localeCompare(b.name))]),
    ) as Record<PartType, typeof allParts>,
  );

  const complete = $derived(PART_TYPES.every((t) => builder.sel[t]));
  const existing = $derived(($combos ?? []).find((c) => sameParts(c, builder.sel)));

  const bestTimes = $derived.by(() => {
    const best = new Map<string, number>();
    for (const r of $runs ?? []) {
      if (r.comboId && r.ms > (best.get(r.comboId) ?? 0)) best.set(r.comboId, r.ms);
    }
    return best;
  });

  const savedSorted = $derived(
    [...($combos ?? [])].sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.createdAt - a.createdAt),
  );

  function flash(text: string) {
    message = text;
    setTimeout(() => (message = ''), 2000);
  }

  function randomize() {
    builder.sel = randomSelection(builder.sel, builder.locked, pool);
    builder.deck = null;
  }

  function makeDeck() {
    builder.deck = randomDeck(pool, 3);
    if (!builder.deck) flash('Zu wenige verschiedene Teile für ein 3er-Deck.');
  }

  async function save(sel: Selection, name?: string) {
    if (($combos ?? []).some((c) => sameParts(c, sel))) return;
    const combo: Combo = {
      id: newId(),
      name: name?.trim() || undefined,
      bladeId: sel.blade!,
      ratchetId: sel.ratchet!,
      bitId: sel.bit!,
      favorite: false,
      createdAt: Date.now(),
    };
    await db.combos.add(combo);
  }

  async function saveCurrent() {
    await save(builder.sel, nickname);
    nickname = '';
    flash('Gespeichert!');
  }

  async function saveDeck() {
    for (const sel of builder.deck ?? []) await save(sel);
    flash('Deck gespeichert!');
  }

  function load(c: Combo) {
    builder.sel = selectionOf(c);
    builder.deck = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function rename(c: Combo) {
    const name = prompt('Name für diesen Bey (leer = Standardname):', c.name ?? '');
    if (name !== null) await db.combos.update(c.id, { name: name.trim() || undefined });
  }

  async function remove(c: Combo) {
    if (confirm(`„${comboName(c, byId)}“ löschen? Zeiten und Turniere bleiben erhalten.`)) {
      await db.combos.delete(c.id);
    }
  }
</script>

<h1>Beycrafting</h1>

{#if $parts && ownedCount === 0}
  <div class="card">
    <p>Du hast noch keine Teile als „besitze ich“ markiert.</p>
    <a class="btn primary" href="#/collection">Zur Sammlung</a>
  </div>
{/if}

<section class="card">
  <div class="preview">
    <div class="name">{complete ? partsName(builder.sel, byId) : 'Wähle deine Teile'}</div>
    {#if existing}
      <div class="small muted">Gespeichert{existing.name ? ` als „${existing.name}“` : ''}</div>
    {/if}
  </div>

  <div class="stack">
    {#each PART_TYPES as type (type)}
      <div class="row">
        <label class="field grow">
          <span>{PART_LABEL[type]}</span>
          <select
            value={builder.sel[type] ?? ''}
            onchange={(e) => {
              builder.sel[type] = e.currentTarget.value || null;
              builder.deck = null;
            }}
          >
            <option value="">– wählen –</option>
            {#if builder.sel[type] && !options[type].some((p) => p.id === builder.sel[type])}
              <option value={builder.sel[type]}>{byId.get(builder.sel[type]!)?.name}</option>
            {/if}
            {#each options[type] as p (p.id)}
              <option value={p.id}>{p.name}{p.abbr ? ` (${p.abbr})` : ''}</option>
            {/each}
          </select>
        </label>
        <button
          class="icon lock"
          class:on={builder.locked[type]}
          title={builder.locked[type] ? 'Fixiert – wird beim Würfeln behalten' : 'Fixieren'}
          aria-pressed={builder.locked[type]}
          onclick={() => (builder.locked[type] = !builder.locked[type])}
        >{builder.locked[type] ? '🔒' : '🔓'}</button>
      </div>
    {/each}
  </div>

  <label class="check small" style="margin-top: .8rem">
    <input type="checkbox" bind:checked={settings.ownedOnly} />
    Nur eigene Teile verwenden
  </label>

  <div class="spacer"></div>
  <button class="primary full big" onclick={randomize}>🎲 Zufälliger Bey</button>

  {#if complete && !existing}
    <div class="row" style="margin-top: .6rem">
      <input class="grow" placeholder="Name (optional)" bind:value={nickname} maxlength="40" />
      <button onclick={saveCurrent}>💾 Speichern</button>
    </div>
  {/if}
  {#if message}<p class="small center" style="margin: .6rem 0 0">{message}</p>{/if}
</section>

<section class="card">
  <div class="row">
    <h2 class="grow" style="margin: 0">Zufälliges 3er-Deck</h2>
    <button onclick={makeDeck}>🎲 Deck</button>
  </div>
  <p class="small muted" style="margin: .4rem 0 0">Jedes Teil kommt höchstens einmal vor.</p>
  {#if builder.deck}
    <ul class="list">
      {#each builder.deck as sel, i (i)}
        <li>
          <span class="badge">{i + 1}</span>
          <span class="grow">{partsName(sel, byId)}</span>
          {#if ($combos ?? []).some((c) => sameParts(c, sel))}<span class="badge">gespeichert</span>{/if}
        </li>
      {/each}
    </ul>
    <button class="full" onclick={saveDeck}>💾 Alle speichern</button>
  {/if}
</section>

<section class="card">
  <h2>Gespeicherte Beys <span class="badge">{savedSorted.length}</span></h2>
  {#if savedSorted.length === 0}
    <p class="empty">Noch keine Beys gespeichert.</p>
  {:else}
    <ul class="list">
      {#each savedSorted as c (c.id)}
        <li>
          <button
            class="icon ghost star"
            class:on={c.favorite}
            title="Favorit"
            aria-pressed={c.favorite}
            onclick={() => db.combos.update(c.id, { favorite: !c.favorite })}
          >{c.favorite ? '★' : '☆'}</button>
          <button class="ghost grow combo" onclick={() => load(c)} title="In den Baukasten laden">
            <span class="title">{comboName(c, byId)}</span>
            {#if c.name}<span class="small muted">{partsName(selectionOf(c), byId)}</span>{/if}
          </button>
          {#if bestTimes.has(c.id)}<span class="badge">⏱ {formatTime(bestTimes.get(c.id)!)}s</span>{/if}
          <button class="icon ghost" title="Umbenennen" onclick={() => rename(c)}>✏️</button>
          <button class="icon ghost" title="Löschen" onclick={() => remove(c)}>🗑️</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .preview {
    text-align: center;
    padding: .6rem 0 1rem;
  }
  .preview .name {
    font-size: 1.4rem;
    font-weight: 800;
    background: linear-gradient(135deg, var(--accent), var(--accent-2));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .lock { align-self: flex-end; height: 2.75rem; }
  .lock.on { border-color: var(--accent-2); background: #3a2f12; }
  .big { padding: .9rem; font-size: 1.05rem; }
  .star { color: var(--muted); font-size: 1.2rem; border: none; }
  .star.on { color: var(--accent-2); }
  .combo {
    border: none;
    padding: .2rem .3rem;
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
    text-align: left;
  }
  .combo .title { font-weight: 600; }
  li .icon.ghost { border: none; padding: .3rem; min-width: 2rem; }
</style>
