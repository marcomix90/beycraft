<script lang="ts">
  import ArenaImage from '../components/ArenaImage.svelte';
  import ComboSelect from '../components/ComboSelect.svelte';
  import { activeArenas } from '../lib/arena';
  import NameInput from '../components/NameInput.svelte';
  import { arenas, playerNames, tournaments } from '../lib/data';
  import { db, newId } from '../lib/db';
  import { formatDate } from '../lib/format';
  import { go } from '../lib/router.svelte';
  import { assignArenas, createBracket } from '../lib/tournament';
  import type { Player, Tournament } from '../lib/types';

  const WIN_OPTIONS = [1, 2, 3, 4, 5];

  let showForm = $state(false);
  let name = $state('');
  let winsNeeded = $state(3);
  let count = $state(4);
  let players = $state<{ name: string; comboId?: string }[]>([]);
  /** 'random' or the id of the fixed arena. */
  let arenaChoice = $state('random');

  const usableArenas = $derived(activeArenas($arenas ?? []));

  // Keep the player rows in step with the chosen number of participants.
  $effect(() => {
    const n = Math.max(2, Math.min(64, Math.floor(count) || 2));
    while (players.length < n) players.push({ name: '' });
    if (players.length > n) players.length = n;
  });

  const running = $derived(($tournaments ?? []).filter((t) => !t.championId));
  const finished = $derived(($tournaments ?? []).filter((t) => t.championId));

  function openForm() {
    name = `Turnier ${new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}`;
    arenaChoice = usableArenas.length > 1 ? 'random' : (usableArenas[0]?.id ?? 'random');
    showForm = true;
  }

  async function create(e: SubmitEvent) {
    e.preventDefault();
    const list: Player[] = $state.snapshot(players).map((p, i) => ({
      id: newId(),
      name: p.name.trim() || `Spieler ${i + 1}`,
      comboId: p.comboId,
    }));
    const arenaIds = usableArenas.map((a) => a.id);
    const random = arenaChoice === 'random' && arenaIds.length > 1;
    const fixedId = random ? undefined : arenaChoice === 'random' ? arenaIds[0] : arenaChoice;
    const t: Tournament = {
      id: newId(),
      name: name.trim() || 'Turnier',
      winsNeeded,
      arenaMode: random ? 'random' : 'fixed',
      arenaId: fixedId,
      players: list,
      rounds: assignArenas(createBracket(list), random ? 'random' : 'fixed', arenaIds, fixedId),
      championId: null,
      createdAt: Date.now(),
    };
    await db.tournaments.add(t);
    showForm = false;
    players = [];
    go(`/tournament/${t.id}`);
  }

  const winnerName = (t: Tournament) => t.players.find((p) => p.id === t.championId)?.name;
</script>

<h1>Turniere</h1>

{#if showForm}
  <form class="card stack" onsubmit={create}>
    <h2>Neues Turnier</h2>
    <label class="field">
      <span>Name</span>
      <input bind:value={name} maxlength="40" />
    </label>

    <div>
      <span class="label">Siege zum Weiterkommen</span>
      <div class="segmented">
        {#each WIN_OPTIONS as w (w)}
          <button type="button" class:active={winsNeeded === w} onclick={() => (winsNeeded = w)}>{w}</button>
        {/each}
      </div>
    </div>

    {#if usableArenas.length > 1}
      <div role="radiogroup" aria-label="Arena">
        <span class="label">Arena</span>
        <div class="arena-options">
          <label class="arena-option" class:active={arenaChoice === 'random'}>
            <input type="radio" name="arena" value="random" bind:group={arenaChoice} />
            <span class="dice" aria-hidden="true">🎲</span>
            <span class="grow">Zufällig je Match<br /><span class="small muted">gleichmäßig auf alle Arenen verteilt</span></span>
          </label>
          {#each usableArenas as a (a.id)}
            <label class="arena-option" class:active={arenaChoice === a.id}>
              <input type="radio" name="arena" value={a.id} bind:group={arenaChoice} />
              <ArenaImage arena={a} size={36} />
              <span class="grow">Fest: {a.name}</span>
            </label>
          {/each}
        </div>
      </div>
    {:else if usableArenas.length === 1}
      <p class="small muted" style="margin: 0">Arena: {usableArenas[0].name}</p>
    {/if}

    <div>
      <span class="label">Anzahl Teilnehmer</span>
      <div class="row">
        <button type="button" class="icon" onclick={() => (count = Math.max(2, count - 1))}>−</button>
        <input type="number" min="2" max="64" bind:value={count} class="center" style="width: 5rem" aria-label="Anzahl Teilnehmer" />
        <button type="button" class="icon" onclick={() => (count = Math.min(64, count + 1))}>+</button>
      </div>
    </div>

    <div>
      <span class="label">Teilnehmer und Beys (optional, für die Statistik)</span>
      <ol class="players">
        {#each players as p, i (i)}
          <li>
            <span class="num">{i + 1}</span>
            <NameInput bind:value={p.name} suggestions={$playerNames ?? []} placeholder="Spieler {i + 1}" />
            <ComboSelect bind:value={p.comboId} label="" emptyLabel="Bey wählen" compact />
          </li>
        {/each}
      </ol>
    </div>

    <div class="row">
      <button type="button" class="ghost" onclick={() => (showForm = false)}>Abbrechen</button>
      <button type="submit" class="primary grow">🎲 Turnierbaum auslosen</button>
    </div>
  </form>
{:else}
  <button class="primary full" onclick={openForm}>➕ Neues Turnier</button>
  <div class="spacer"></div>
{/if}

{#if running.length}
  <section class="card">
    <h2>Laufend</h2>
    <ul class="list">
      {#each running as t (t.id)}
        <li>
          <a class="grow" href="#/tournament/{t.id}">{t.name}</a>
          <span class="badge">{t.players.length} Spieler · {t.winsNeeded} Siege</span>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<section class="card">
  <h2>Abgeschlossen</h2>
  {#if finished.length === 0}
    <p class="empty">Noch keine abgeschlossenen Turniere.</p>
  {:else}
    <ul class="list">
      {#each finished as t (t.id)}
        <li>
          <a class="grow" href="#/tournament/{t.id}">
            {t.name}<br /><span class="small muted">{formatDate(t.finishedAt ?? t.createdAt)}</span>
          </a>
          <span class="badge gold">🏆 {winnerName(t)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .arena-options { display: grid; gap: .4rem; }
  .arena-option {
    display: flex;
    align-items: center;
    gap: .6rem;
    padding: .5rem .7rem;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--bg);
    cursor: pointer;
  }
  .arena-option.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .arena-option input { position: absolute; opacity: 0; pointer-events: none; }
  .arena-option:has(input:focus-visible) { outline: 2px solid var(--cyan); }
  .dice { width: 36px; text-align: center; font-size: 1.4rem; }
  .label { display: block; font-size: .8rem; color: var(--muted); margin-bottom: .3rem; }
  .players { list-style: none; padding: 0; margin: 0; display: grid; gap: .4rem; }
  .players li { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) minmax(0, 1fr); gap: .4rem; align-items: center; }
  .num { color: var(--muted); text-align: right; font-size: .85rem; }
  a { color: var(--text); text-decoration: none; }
</style>
