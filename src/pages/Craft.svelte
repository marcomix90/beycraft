<script lang="ts" module>
  import type { PartType } from '../lib/types';
  import type { Selection } from '../lib/combo';

  // Kept at module level so the builder survives switching tabs.
  const builder = $state({
    sel: { blade: null, ratchet: null, bit: null } as Selection,
    locked: { blade: false, ratchet: false, bit: false } as Record<PartType, boolean>,
    deck: null as Selection[] | null,
    /** Ratchet variant in hand (only for crafting; saved combos do not store it). */
    variant: null as string | null,
    deckVariants: [] as (string | null)[],
  });
  /** Last builder combo handed to the timetrial; visiting Craft alone must not override a choice made there. */
  let handedOver: string | undefined;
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
  import PartImage from '../components/PartImage.svelte';
  import PartPicker from '../components/PartPicker.svelte';
  import ComboThumbs from '../components/ComboThumbs.svelte';
  import type { PickerEntry } from '../components/PartPicker.svelte';
  import { defaultVariant, findVariant, pickVariant } from '../lib/variants';
  import { active } from '../lib/selection.svelte';

  let picking = $state<PartType | null>(null);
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
  // Picker tiles: every (owned) variant of a part gets its own tile.
  const entries = $derived(
    Object.fromEntries(
      PART_TYPES.map((t) => [
        t,
        options[t].flatMap((part): PickerEntry[] => {
          const variants = (part.variants ?? []).filter((v) => !settings.ownedOnly || v.owned > 0);
          return variants.length ? variants.map((variant) => ({ part, variant })) : [{ part }];
        }),
      ]),
    ) as Record<PartType, PickerEntry[]>,
  );
  const ratchetPart = $derived(builder.sel.ratchet ? byId.get(builder.sel.ratchet) : undefined);
  const variantLabel = (partId: string | null, variantId: string | null) =>
    findVariant(partId ? byId.get(partId) : undefined, variantId)?.label;

  const complete = $derived(PART_TYPES.every((t) => builder.sel[t]));
  const existing = $derived(($combos ?? []).find((c) => sameParts(c, builder.sel)));

  // A newly saved or loaded bey becomes the preselected bey in the timetrial.
  $effect(() => {
    if (!$combos) return; // wait until loaded, otherwise the first run looks like a change
    const id = existing?.id;
    if (id && id !== handedOver) active.comboId = id;
    handedOver = id;
  });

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
    if (!builder.locked.ratchet) {
      builder.variant = pickVariant(builder.sel.ratchet ? byId.get(builder.sel.ratchet) : undefined, settings.ownedOnly);
    }
    builder.deck = null;
  }

  function makeDeck() {
    builder.deck = randomDeck(pool, 3);
    builder.deckVariants = (builder.deck ?? []).map((sel) =>
      pickVariant(sel.ratchet ? byId.get(sel.ratchet) : undefined, settings.ownedOnly),
    );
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
    active.comboId = combo.id;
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
    // Keep the variant in hand if the ratchet stays the same, otherwise take the first one.
    const part = byId.get(c.ratchetId);
    if (c.ratchetId !== builder.sel.ratchet || !findVariant(part, builder.variant)) {
      builder.variant = defaultVariant(part, settings.ownedOnly);
    }
    builder.sel = selectionOf(c);
    active.comboId = c.id;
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

  <div class="slots">
    {#each PART_TYPES as type (type)}
      {@const part = builder.sel[type] ? byId.get(builder.sel[type]!) : undefined}
      <div class="slot">
        <span class="slot-label">{PART_LABEL[type]}</span>
        <button class="slot-pick" onclick={() => (picking = type)} aria-label="{PART_LABEL[type]} wählen{part ? `, aktuell ${part.name}` : ''}">
          <PartImage {part} {type} size={88} variant={type === 'ratchet' ? builder.variant : null} />
          <span class="slot-name">
            {part?.name ?? 'wählen'}
            {#if type === 'ratchet' && findVariant(ratchetPart, builder.variant)}
              <span class="slot-variant">{findVariant(ratchetPart, builder.variant)?.label}</span>
            {/if}
          </span>
        </button>
        <button
          class="lock"
          class:on={builder.locked[type]}
          title={builder.locked[type] ? 'Fixiert – wird beim Würfeln behalten' : 'Fixieren'}
          aria-pressed={builder.locked[type]}
          aria-label="{PART_LABEL[type]} fixieren"
          onclick={() => (builder.locked[type] = !builder.locked[type])}
        >{builder.locked[type] ? '🔒' : '🔓'}</button>
      </div>
    {/each}
  </div>

  {#each PART_TYPES as type (type)}
    <PartPicker
      bind:open={() => picking === type, (v) => { if (!v && picking === type) picking = null; }}
      {type}
      entries={entries[type]}
      value={builder.sel[type]}
      variant={type === 'ratchet' ? builder.variant : null}
      onpick={(id, variant) => {
        builder.sel[type] = id;
        if (type === 'ratchet') builder.variant = variant ?? defaultVariant(byId.get(id), settings.ownedOnly);
        builder.deck = null;
      }}
    />
  {/each}

  <label class="check small" style="margin-top: .8rem">
    <input type="checkbox" bind:checked={settings.ownedOnly} />
    Nur eigene Teile verwenden
  </label>

  <div class="spacer"></div>
  {#if complete && !existing}
    <input class="nickname" placeholder="Name (optional)" bind:value={nickname} maxlength="40" aria-label="Name (optional)" />
  {/if}
  <div class="actions">
    <button class="dice" onclick={randomize} aria-label="Zufälliger Bey" title="Zufälliger Bey">🎲</button>
    {#if complete && !existing}
      <button class="save" onclick={saveCurrent}>💾 Speichern</button>
    {:else}
      <span class="hint">{existing ? '✓ Schon gespeichert' : 'Teile wählen oder würfeln'}</span>
    {/if}
  </div>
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
          <ComboThumbs {sel} ratchetVariant={builder.deckVariants[i]} />
          <span class="grow">
            {partsName(sel, byId)}
            {#if variantLabel(sel.ratchet, builder.deckVariants[i])}
              <span class="small muted">· Ratsche {variantLabel(sel.ratchet, builder.deckVariants[i])}</span>
            {/if}
          </span>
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
            <ComboThumbs sel={selectionOf(c)} />
            <span class="combo-text">
              <span class="title">{comboName(c, byId)}</span>
              {#if c.name}<span class="small muted">{partsName(selectionOf(c), byId)}</span>{/if}
            </span>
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
  .slots { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5rem; }
  .slot { display: flex; flex-direction: column; align-items: stretch; gap: .35rem; min-width: 0; }
  .slot-label { font-size: .8rem; color: var(--muted); text-align: center; }
  .slot-pick {
    flex-direction: column;
    gap: .4rem;
    padding: .5rem .3rem;
    background: var(--bg);
    flex: 1;
  }
  .slot-variant { display: block; font-size: .72rem; font-weight: 500; color: var(--muted); }
  .slot-name {
    font-size: .85rem;
    font-weight: 600;
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
    min-height: 2.3em;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
  }
  .lock { padding: .35rem; font-size: .9rem; }
  .lock.on { border-color: var(--accent-2); background: #3a2f12; }
  .nickname { margin-bottom: .6rem; }
  /* Dice and save button side by side, both large and coloured. */
  .actions { display: flex; gap: .6rem; align-items: stretch; min-height: 4rem; }
  .dice {
    flex: 0 0 4.5rem;
    font-size: 2.2rem;
    padding: 0;
    border: none;
    background: linear-gradient(135deg, var(--accent), var(--accent-2));
    box-shadow: 0 6px 18px #ff4d6d33;
  }
  .save {
    flex: 1;
    font-size: 1.15rem;
    font-weight: 800;
    border: none;
    color: #06231c;
    background: linear-gradient(135deg, #3ddc97, #4cc9f0);
    box-shadow: 0 6px 18px #3ddc9733;
  }
  .hint {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--border);
    border-radius: 10px;
    color: var(--muted);
    font-size: .9rem;
  }
  .star { color: var(--muted); font-size: 1.2rem; border: none; }
  .star.on { color: var(--accent-2); }
  .combo {
    border: none;
    padding: .2rem .3rem;
    justify-content: flex-start;
    gap: .6rem;
    text-align: left;
  }
  .combo-text { display: flex; flex-direction: column; min-width: 0; }
  .combo .title { font-weight: 600; }
  li .icon.ghost { border: none; padding: .3rem; min-width: 2rem; }
</style>
