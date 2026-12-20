<script lang="ts">
  import { liveQuery } from 'dexie';
  import ArenaImage from '../components/ArenaImage.svelte';
  import CountdownButton from '../components/CountdownButton.svelte';
  import Sheet from '../components/Sheet.svelte';
  import { activeArenas } from '../lib/arena';
  import { comboName } from '../lib/combo';
  import { arenas, combos, parts } from '../lib/data';
  import { db } from '../lib/db';
  import { go } from '../lib/router.svelte';
  import { roundName, scoreMatch, setMatchArena } from '../lib/tournament';
  import type { Match, Tournament } from '../lib/types';

  let { id }: { id: string } = $props();

  let t = $state.raw<Tournament | undefined>();
  let loaded = $state(false);
  $effect(() => {
    const sub = liveQuery(() => db.tournaments.get(id)).subscribe((value) => {
      t = value;
      loaded = true;
    });
    return () => sub.unsubscribe();
  });

  let view = $state<'rounds' | 'tree'>('rounds');
  let chosenRound = $state<number | null>(null);

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
  const comboById = $derived(new Map(($combos ?? []).map((c) => [c.id, c])));
  const playerById = $derived(new Map((t?.players ?? []).map((p) => [p.id, p])));
  const arenaById = $derived(new Map(($arenas ?? []).map((a) => [a.id, a])));
  const usableArenas = $derived(activeArenas($arenas ?? []));

  // Changing the arena of one match (e.g. the drawn arena is in use).
  let arenaPick = $state<{ round: number; index: number } | null>(null);
  let arenaSheetOpen = $state(false);
  const pickedMatch = $derived(arenaPick && t ? t.rounds[arenaPick.round][arenaPick.index] : undefined);

  function openArenaPick(round: number, index: number) {
    arenaPick = { round, index };
    arenaSheetOpen = true;
  }

  async function chooseArena(arenaId: string) {
    if (t && arenaPick) await db.tournaments.put(setMatchArena(t, arenaPick.round, arenaPick.index, arenaId));
    arenaSheetOpen = false;
  }

  function redraw() {
    const others = usableArenas.filter((a) => a.id !== pickedMatch?.arenaId);
    if (others.length) void chooseArena(others[Math.floor(Math.random() * others.length)].id);
  }

  /** First round that still has a match to play. */
  const activeRound = $derived.by(() => {
    if (!t) return 0;
    const i = t.rounds.findIndex((r) => r.some((m) => m.a && m.b && !m.winner));
    return i === -1 ? t.rounds.length - 1 : i;
  });
  const round = $derived(chosenRound ?? activeRound);
  const champion = $derived(t?.championId ? playerById.get(t.championId) : undefined);

  function playerName(pid: string | null) {
    return pid ? (playerById.get(pid)?.name ?? '?') : '';
  }
  function playerCombo(pid: string | null) {
    const cid = pid ? playerById.get(pid)?.comboId : undefined;
    const c = cid ? comboById.get(cid) : undefined;
    return c ? comboName(c, byId) : '';
  }

  async function score(r: number, i: number, side: 'a' | 'b', delta: 1 | -1) {
    if (!t) return;
    const m = t.rounds[r][i];
    const undoingWin = delta === -1 && m.winner === m[side];
    const next = t.rounds[r + 1]?.[Math.floor(i / 2)];
    if (undoingWin && next && (next.winsA || next.winsB)) {
      if (!confirm('Das ändert den Sieger. Ergebnisse späterer Runden mit diesem Spieler werden zurückgesetzt. Fortfahren?')) return;
    }
    const updated = scoreMatch(t, r, i, side, delta);
    await db.tournaments.put(updated);
    // Stay on this round until all its matches are decided, then follow the active round.
    chosenRound = updated.rounds[r].every((x) => x.winner) ? null : r;
  }

  async function remove() {
    if (t && confirm(`Turnier „${t.name}“ löschen?`)) {
      await db.tournaments.delete(t.id);
      go('/tournament');
    }
  }

  const isBye = (r: number, m: Match) => r === 0 && m.a && !m.b;
</script>

{#if !loaded}
  <p class="empty">Lade…</p>
{:else if !t}
  <p class="empty">Turnier nicht gefunden. <a href="#/tournament">Zur Übersicht</a></p>
{:else}
  <div class="row">
    <a href="#/tournament" class="btn ghost icon" aria-label="Zurück">←</a>
    <h1 class="grow" style="margin: 0">{t.name}</h1>
  </div>
  <p class="muted small" style="margin-top: .4rem">
    {t.players.length} Spieler · {t.winsNeeded} {t.winsNeeded === 1 ? 'Sieg' : 'Siege'} zum Weiterkommen
    · Arena: {t.arenaMode === 'random' ? 'zufällig je Match' : (arenaById.get(t.arenaId ?? '')?.name ?? '?')}
  </p>

  {#if champion}
    <section class="card champion">
      <div class="trophy">🏆</div>
      <div class="name">{champion.name}</div>
      {#if playerCombo(champion.id)}<div class="muted">mit {playerCombo(champion.id)}</div>{/if}
    </section>
  {/if}

  <div class="segmented">
    <button class:active={view === 'rounds'} onclick={() => (view = 'rounds')}>Runden</button>
    <button class:active={view === 'tree'} onclick={() => (view = 'tree')}>Turnierbaum</button>
  </div>
  <div class="spacer"></div>

  {#if view === 'rounds'}
    <div class="round-tabs">
      {#each t.rounds as _, r (r)}
        <button class:active={round === r} onclick={() => (chosenRound = r)}>
          {roundName(r, t.rounds.length)}
        </button>
      {/each}
    </div>

    {#each t.rounds[round] as m, i (i)}
      {#if isBye(round, m)}
        <div class="card match bye">
          <div class="side winner"><span class="grow">{playerName(m.a)}</span><span class="badge">Freilos</span></div>
        </div>
      {:else}
        <div class="card match" class:done={m.winner}>
          {#if m.arenaId}
            {@const arena = arenaById.get(m.arenaId)}
            <button class="arena-chip" onclick={() => openArenaPick(round, i)} aria-label="Arena: {arena?.name ?? '?'}, ändern">
              <ArenaImage {arena} size={22} />
              <span class="grow">{arena?.name ?? '?'}</span>
              <span class="edit" aria-hidden="true">✏️</span>
            </button>
          {/if}
          {#each ['a', 'b'] as const as side (side)}
            {@const pid = m[side]}
            {@const wins = side === 'a' ? m.winsA : m.winsB}
            <div class="side" class:winner={pid && m.winner === pid} class:loser={m.winner && m.winner !== pid}>
              <div class="grow who">
                {#if pid}
                  <span class="pname">{playerName(pid)}</span>
                  {#if playerCombo(pid)}<span class="small muted">{playerCombo(pid)}</span>{/if}
                {:else}
                  <span class="muted">wartet …</span>
                {/if}
              </div>
              {#if m.a && m.b}
                <button class="icon" disabled={wins === 0} onclick={() => score(round, i, side, -1)} aria-label="Sieg abziehen">−</button>
                <span class="wins">{wins}</span>
                <button class="icon plus" disabled={!!m.winner} onclick={() => score(round, i, side, 1)} aria-label="Sieg für {playerName(pid)}">+</button>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    {/each}
  {:else}
    <div class="tree">
      {#each t.rounds as matches, r (r)}
        <div class="col">
          <div class="col-title">{roundName(r, t.rounds.length)}</div>
          <div class="col-matches">
            {#each matches as m, i (i)}
              <button class="tmatch" onclick={() => { chosenRound = r; view = 'rounds'; }}>
                {#each ['a', 'b'] as const as side (side)}
                  {@const pid = m[side]}
                  <span class="tside" class:winner={pid && m.winner === pid}>
                    <span class="grow">{pid ? playerName(pid) : isBye(r, m) ? 'Freilos' : '—'}</span>
                    {#if m.a && m.b}<b>{side === 'a' ? m.winsA : m.winsB}</b>{/if}
                  </span>
                {/each}
                {#if m.arenaId}
                  <span class="tarena"><ArenaImage arena={arenaById.get(m.arenaId)} size={14} />{arenaById.get(m.arenaId)?.name ?? '?'}</span>
                {/if}
              </button>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {/if}

  <div class="spacer"></div>
  <button class="danger full" onclick={remove}>Turnier löschen</button>
  {#if !champion}
    <!-- room for the countdown bar, which is only needed while matches are played -->
    <div style="height: 5.5rem"></div>
    <CountdownButton />
  {/if}

  <Sheet bind:open={arenaSheetOpen} title="Arena für dieses Match">
    <div class="arena-list">
      {#each usableArenas as a (a.id)}
        <button class="arena-option" class:selected={a.id === pickedMatch?.arenaId} onclick={() => chooseArena(a.id)}>
          <ArenaImage arena={a} size={48} />
          <span class="grow">{a.name}</span>
        </button>
      {/each}
      {#if usableArenas.length > 1}
        <button class="arena-option" onclick={redraw}>
          <span class="dice" aria-hidden="true">🎲</span>
          <span class="grow">Andere Arena auslosen</span>
        </button>
      {/if}
    </div>
  </Sheet>
{/if}

<style>
  .champion { text-align: center; border-color: var(--accent-2); background: linear-gradient(180deg, #3a2f1255, var(--surface)); }
  .champion .trophy { font-size: 2.6rem; }
  .champion .name { font-size: 1.5rem; font-weight: 800; color: var(--accent-2); }

  .round-tabs { display: flex; gap: .4rem; overflow-x: auto; margin-bottom: .8rem; padding-bottom: 2px; }
  .round-tabs button { white-space: nowrap; padding: .4rem .8rem; font-size: .9rem; color: var(--muted); }
  .round-tabs button.active { color: var(--text); border-color: var(--accent); }

  .match { padding: .4rem .8rem; margin-bottom: .6rem; }
  .match.done { border-color: #3ddc9755; }
  .side { display: flex; align-items: center; gap: .5rem; padding: .45rem 0; }
  .side + .side { border-top: 1px solid var(--border); }
  .who { display: flex; flex-direction: column; }
  .pname { font-weight: 600; }
  .side.winner .pname::before { content: '✓ '; color: var(--good); }
  .side.loser { opacity: .5; }
  .wins { font-size: 1.4rem; font-weight: 800; min-width: 1.6rem; text-align: center; font-variant-numeric: tabular-nums; }
  .plus:not(:disabled) { border-color: var(--accent); }
  .bye { opacity: .7; }

  .tree { display: flex; gap: .6rem; overflow-x: auto; padding-bottom: .5rem; }
  .col { display: flex; flex-direction: column; flex: 1 0 108px; min-width: 0; }
  .tside .grow { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .col-title { font-size: .8rem; color: var(--muted); text-align: center; margin-bottom: .4rem; }
  .col-matches { flex: 1; display: flex; flex-direction: column; justify-content: space-around; gap: .5rem; }
  .tmatch {
    flex-direction: column;
    align-items: stretch;
    padding: 0;
    gap: 0;
    font-size: .85rem;
    background: var(--surface);
    overflow: hidden;
  }
  .tside { display: flex; gap: .4rem; padding: .35rem .5rem; text-align: left; }
  .tside + .tside { border-top: 1px solid var(--border); }
  .tarena {
    display: flex;
    align-items: center;
    gap: .3rem;
    padding: .2rem .5rem;
    font-size: .7rem;
    color: var(--muted);
    border-top: 1px solid var(--border);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .arena-chip {
    width: 100%;
    justify-content: flex-start;
    gap: .45rem;
    border: none;
    background: transparent;
    padding: .35rem 0 .3rem;
    font-size: .8rem;
    color: var(--muted);
    border-bottom: 1px dashed var(--border);
    border-radius: 0;
    text-align: left;
  }
  .arena-chip .grow { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .arena-chip .edit { font-size: .7rem; opacity: .6; }
  .arena-list { display: grid; gap: .4rem; }
  .arena-option { justify-content: flex-start; gap: .8rem; padding: .5rem .6rem; text-align: left; }
  .arena-option.selected { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .dice { width: 48px; text-align: center; font-size: 1.6rem; }
  .tside.winner { background: #3ddc9722; font-weight: 600; }
</style>
