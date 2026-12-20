<script lang="ts" module>
  // List view survives tab switches; the selected bey is shared with Beycrafting (selection.svelte.ts).
  const prefs = $state({ view: 'best' as 'best' | 'recent' });
</script>

<script lang="ts">
  import { onDestroy } from 'svelte';
  import ArenaSelect from '../components/ArenaSelect.svelte';
  import ComboSelect from '../components/ComboSelect.svelte';
  import { activeArenas } from '../lib/arena';
  import NameInput from '../components/NameInput.svelte';
  import RunEditor from '../components/RunEditor.svelte';
  import { comboName } from '../lib/combo';
  import { arenas, combos, parts, playerNames, runs } from '../lib/data';
  import { active } from '../lib/selection.svelte';
  import { db, newId } from '../lib/db';
  import { BEEPS, VOICES, programFor, type CountdownProgram } from '../lib/countdown';
  import { beep, keepAwake, loadSound, playSound, say, unlockAudio, vibrate } from '../lib/feedback';
  import { formatDate, formatTime } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import type { TimeRun } from '../lib/types';

  type Phase = 'idle' | 'countdown' | 'running' | 'done';

  /** Taps right after the start are ignored so a double tap doesn't stop the run. */
  const STOP_GUARD_MS = 600;
  /** Wait at most this long for a recording that is still loading; then fall back to beeps. */
  const LOAD_WAIT_MS = 500;

  let phase = $state<Phase>('idle');
  let display = $state('Start');
  let elapsed = $state(0);
  let lastRunId = $state<string | null>(null);
  let editOpen = $state(false);
  let editId = $state<string | null>(null);
  let startedAt = 0;
  let timers: number[] = [];
  let frame = 0;
  let stopSound: () => void = () => {};
  let releaseWakeLock: () => void = () => {};

  // Load the recordings in the background so the countdown starts without delay.
  for (const v of VOICES) loadSound(v.audio!.url).catch(() => {});

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
  const comboById = $derived(new Map(($combos ?? []).map((c) => [c.id, c])));
  // Read from the live list so edits to the last run show up immediately.
  const lastRun = $derived(lastRunId ? (($runs ?? []).find((r) => r.id === lastRunId) ?? null) : null);
  const editRun = $derived(editId ? ($runs ?? []).find((r) => r.id === editId) : undefined);

  // A preselected bey may have been deleted in the meantime.
  $effect(() => {
    if ($combos && active.comboId && !$combos.some((c) => c.id === active.comboId)) active.comboId = undefined;
  });

  function edit(r: TimeRun) {
    editId = r.id;
    editOpen = true;
  }

  // Without a valid choice (first start, arena archived or deleted) use the first active arena.
  $effect(() => {
    const usable = $arenas ? activeArenas($arenas) : undefined;
    if (usable?.length && !usable.some((a) => a.id === settings.arenaId)) settings.arenaId = usable[0].id;
  });
  const arena = $derived(($arenas ?? []).find((a) => a.id === settings.arenaId));

  // Times of different arenas are not comparable: the list only shows the selected arena.
  const filtered = $derived(
    ($runs ?? []).filter(
      (r) => r.arenaId === settings.arenaId && (!active.comboId || r.comboId === active.comboId),
    ),
  );
  const best = $derived([...filtered].sort((a, b) => b.ms - a.ms).slice(0, 10));
  const recent = $derived(filtered.slice(0, 20));
  const shown = $derived(prefs.view === 'best' ? best : recent);
  const rank = $derived(
    lastRun ? [...filtered].sort((a, b) => b.ms - a.ms).findIndex((r) => r.id === lastRun!.id) + 1 : 0,
  );

  function comboLabel(id?: string) {
    const c = id ? comboById.get(id) : undefined;
    return c ? comboName(c, byId) : '';
  }

  async function start() {
    unlockAudio(); // must happen synchronously inside the tap
    phase = 'countdown';
    display = '…';
    lastRunId = null;
    void keepAwake().then((release) => (releaseWakeLock = release));

    let program: CountdownProgram = programFor(settings.countdown);
    // t0 = performance.now() value at which countdown time 0 is heard.
    let t0 = performance.now() + 60;
    if (program.audio) {
      const timeout = new Promise<null>((r) => setTimeout(() => r(null), LOAD_WAIT_MS));
      const buffer = await Promise.race([loadSound(program.audio.url).catch(() => null), timeout]);
      if (phase !== 'countdown') return; // cancelled while loading
      if (buffer) {
        const playback = playSound(buffer, program.audio.offset, program.audio.gain);
        stopSound = playback.stop;
        t0 = playback.heardAt;
      } else {
        program = BEEPS;
        t0 = performance.now() + 60;
      }
    }

    const at = (ms: number, fn: () => void) =>
      timers.push(window.setTimeout(fn, Math.max(0, t0 + ms - performance.now())));
    for (const cue of program.cues) {
      at(cue.at, () => {
        display = cue.text;
        if (program.beeps && cue.beep) beep(cue.beep);
        if (program.speech && cue.speak) say(cue.speak);
        if (settings.vibrate) vibrate(60);
      });
    }
    // The timer starts exactly when "Rip" is heard, even if the timeout fires a bit late.
    const ripAt = t0 + program.ripAt;
    at(program.ripAt, () => rip(ripAt, program.beeps));
  }

  function rip(at: number, withBeep = false) {
    startedAt = at;
    phase = 'running';
    display = 'RIP!';
    if (withBeep) beep(990, 0.4);
    if (settings.vibrate) vibrate(200);
    const tick = () => {
      elapsed = Math.max(0, performance.now() - startedAt);
      frame = requestAnimationFrame(tick);
    };
    tick();
  }

  async function stop() {
    const ms = performance.now() - startedAt;
    if (ms < STOP_GUARD_MS) return;
    cancelAnimationFrame(frame);
    elapsed = ms;
    phase = 'done';
    releaseWakeLock();
    if (settings.vibrate) vibrate([40, 40, 40]);
    const run: TimeRun = {
      id: newId(),
      ms: Math.round(ms),
      arenaId: settings.arenaId,
      comboId: active.comboId,
      player: settings.lastPlayer.trim() || undefined,
      createdAt: Date.now(),
    };
    await db.runs.add(run);
    lastRunId = run.id;
  }

  function cancel() {
    timers.forEach(clearTimeout);
    timers = [];
    stopSound();
    stopSound = () => {};
    cancelAnimationFrame(frame);
    releaseWakeLock();
    phase = 'idle';
    display = 'Start';
  }

  function press() {
    if (phase === 'idle' || phase === 'done') {
      timers = [];
      void start();
    } else if (phase === 'running') {
      void stop();
    }
  }

  // React on touch/press immediately (click fires only on release); keyboard uses click.
  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    press();
  }
  function onClick(e: MouseEvent) {
    if (e.detail === 0) press();
  }

  async function discard() {
    if (lastRun) await db.runs.delete(lastRun.id);
    lastRunId = null;
    phase = 'idle';
    display = 'Start';
  }

  onDestroy(cancel);
</script>

<h1>Timetrial</h1>

<section class="card stack">
  <ComboSelect bind:value={active.comboId} />
  <ArenaSelect bind:value={() => settings.arenaId, (v) => (settings.arenaId = v ?? '')} />
  <div>
    <span class="label">Spieler (optional)</span>
    <NameInput bind:value={settings.lastPlayer} suggestions={$playerNames ?? []} label="Spieler" />
  </div>
</section>

<RunEditor bind:open={editOpen} run={editRun} />

<div class="arena">
  <button
    class="launch {phase}"
    disabled={phase === 'countdown'}
    onpointerdown={onPointerDown}
    onclick={onClick}
    aria-live="polite"
  >
    {#if phase === 'running' || phase === 'done'}
      <span class="time">{formatTime(elapsed, phase === 'done' ? 2 : 1)}<small>s</small></span>
      <span class="hint">{phase === 'running' ? 'Tippen zum Stoppen' : 'Nochmal'}</span>
    {:else if phase === 'countdown'}
      <span class="count">{display}</span>
    {:else}
      <span class="count">Start</span>
      <span class="hint">3, 2, 1 … Let it Rip!</span>
    {/if}
  </button>

  {#if phase === 'countdown' || phase === 'running'}
    <button class="ghost small" onclick={cancel}>Abbrechen</button>
  {:else if phase === 'done' && lastRun}
    <div class="result">
      {#if rank > 0}
        <span>{rank === 1 && filtered.length > 1 ? '🏅 Neue Bestzeit!' : `Platz ${rank} von ${filtered.length}`}</span>
      {/if}
      <button class="ghost small" onclick={() => edit(lastRun!)}>✏️ Bearbeiten</button>
      <button class="ghost small" onclick={discard}>Verwerfen</button>
    </div>
  {/if}
</div>

<section class="card">
  <div class="row" style="margin-bottom: .4rem">
    <h2 class="grow" style="margin: 0">
      {active.comboId ? comboLabel(active.comboId) : 'Alle Beys'}
      <span class="small muted arena-name">{arena?.name ?? ''}</span>
    </h2>
  </div>
  <div class="segmented">
    <button class:active={prefs.view === 'best'} onclick={() => (prefs.view = 'best')}>Bestzeiten</button>
    <button class:active={prefs.view === 'recent'} onclick={() => (prefs.view = 'recent')}>Verlauf</button>
  </div>
  {#if shown.length === 0}
    <p class="empty">Noch keine Zeiten.</p>
  {:else}
    <ol class="list">
      {#each shown as r, i (r.id)}
        <li class:highlight={r.id === lastRun?.id}>
          <button class="run" onclick={() => edit(r)} title="Bearbeiten">
            {#if prefs.view === 'best'}<span class="pos">{i + 1}.</span>{/if}
            <span class="ms">{formatTime(r.ms, 2)} s</span>
            <span class="grow small info">
              {#if !active.comboId && r.comboId}<span>{comboLabel(r.comboId) || 'gelöschter Bey'}</span><br />{/if}
              <span class="muted">{r.player ? `${r.player} · ` : ''}{formatDate(r.createdAt)}</span>
            </span>
            <span class="edit" aria-hidden="true">✏️</span>
          </button>
        </li>
      {/each}
    </ol>
  {/if}
</section>

<style>
  .arena {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .6rem;
    margin: 1.5rem 0;
  }
  .launch {
    width: min(70vw, 280px);
    aspect-ratio: 1;
    border-radius: 50%;
    flex-direction: column;
    gap: .3rem;
    border: 4px solid var(--border);
    background: radial-gradient(circle at 50% 35%, #2a3060, var(--surface));
    box-shadow: 0 0 0 8px #ffffff08, 0 20px 50px #0008;
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
  }
  .launch.idle, .launch.done { border-color: var(--accent); }
  .launch.countdown { border-color: var(--accent-2); opacity: 1; }
  .launch.running {
    border-color: var(--good);
    animation: pulse 1.2s ease-in-out infinite;
  }
  .launch.done { box-shadow: 0 0 0 8px #ff4d6d22, 0 20px 50px #0008; }
  .count { font-size: 3.4rem; font-weight: 900; letter-spacing: -.02em; }
  .time { font-size: 3.2rem; font-weight: 800; font-variant-numeric: tabular-nums; }
  .time small { font-size: 1.2rem; margin-left: .15rem; color: var(--muted); }
  .hint { font-size: .85rem; color: var(--muted); }
  .result { display: flex; align-items: center; gap: .8rem; }
  .pos { width: 1.8rem; color: var(--muted); }
  .ms { font-weight: 700; font-variant-numeric: tabular-nums; min-width: 5rem; }
  li.highlight { background: #ff4d6d14; }
  .list > li { padding: 0; }
  .run {
    width: 100%;
    justify-content: flex-start;
    gap: .5rem;
    border: none;
    background: transparent;
    padding: .6rem .2rem;
    text-align: left;
    border-radius: 0;
  }
  .run .info { line-height: 1.3; }
  .edit { font-size: .85rem; opacity: .5; }
  .arena-name { display: block; font-weight: 400; margin-top: .15rem; }
  .label { display: block; font-size: .8rem; color: var(--muted); margin-bottom: .3rem; }
  @keyframes pulse {
    50% { box-shadow: 0 0 0 16px #3ddc9722, 0 20px 50px #0008; }
  }
</style>
