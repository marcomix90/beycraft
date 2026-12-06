<script lang="ts" module>
  // Selected bey and player survive tab switches.
  const prefs = $state({ comboId: undefined as string | undefined, view: 'best' as 'best' | 'recent' });
</script>

<script lang="ts">
  import { onDestroy } from 'svelte';
  import ComboSelect from '../components/ComboSelect.svelte';
  import { comboName } from '../lib/combo';
  import { combos, parts, runs } from '../lib/data';
  import { db, newId } from '../lib/db';
  import { beep, keepAwake, say, unlockAudio, vibrate } from '../lib/feedback';
  import { formatDate, formatTime } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import type { TimeRun } from '../lib/types';

  type Phase = 'idle' | 'countdown' | 'running' | 'done';

  // Countdown steps: text, start offset in ms. The timer starts at "RIP!".
  const STEPS = [
    { text: '3', at: 0, freq: 440, speak: 'Three' },
    { text: '2', at: 1000, freq: 440, speak: 'Two' },
    { text: '1', at: 2000, freq: 440, speak: 'One' },
    { text: 'Let it', at: 3000, freq: 660, speak: 'Let it rip!' },
  ];
  const RIP_AT = 3600;
  /** Taps right after the start are ignored so a double tap doesn't stop the run. */
  const STOP_GUARD_MS = 600;

  let phase = $state<Phase>('idle');
  let display = $state('Start');
  let elapsed = $state(0);
  let lastRun = $state<TimeRun | null>(null);
  let startedAt = 0;
  let timers: number[] = [];
  let frame = 0;
  let releaseWakeLock: () => void = () => {};

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
  const comboById = $derived(new Map(($combos ?? []).map((c) => [c.id, c])));
  const players = $derived([...new Set(($runs ?? []).map((r) => r.player).filter(Boolean))] as string[]);

  const filtered = $derived(($runs ?? []).filter((r) => !prefs.comboId || r.comboId === prefs.comboId));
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

  function start() {
    unlockAudio();
    phase = 'countdown';
    lastRun = null;
    void keepAwake().then((release) => (releaseWakeLock = release));
    for (const step of STEPS) {
      timers.push(window.setTimeout(() => {
        display = step.text;
        if (settings.beeps) beep(step.freq);
        if (settings.speech) say(step.speak);
        if (settings.vibrate) vibrate(60);
      }, step.at));
    }
    timers.push(window.setTimeout(rip, RIP_AT));
  }

  function rip() {
    startedAt = performance.now();
    phase = 'running';
    display = 'RIP!';
    if (settings.beeps) beep(990, 0.4);
    if (settings.vibrate) vibrate(200);
    const tick = () => {
      elapsed = performance.now() - startedAt;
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
      comboId: prefs.comboId,
      player: settings.lastPlayer.trim() || undefined,
      createdAt: Date.now(),
    };
    await db.runs.add(run);
    lastRun = run;
  }

  function cancel() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(frame);
    releaseWakeLock();
    phase = 'idle';
    display = 'Start';
  }

  function press() {
    if (phase === 'idle' || phase === 'done') {
      timers = [];
      start();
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
    lastRun = null;
    phase = 'idle';
    display = 'Start';
  }

  async function removeRun(r: TimeRun) {
    if (confirm(`Zeit ${formatTime(r.ms, 2)} s löschen?`)) await db.runs.delete(r.id);
  }

  onDestroy(cancel);
</script>

<h1>Timetrial</h1>

<section class="card stack">
  <ComboSelect bind:value={prefs.comboId} />
  <label class="field">
    <span>Spieler (optional)</span>
    <input list="players" bind:value={settings.lastPlayer} placeholder="Name" maxlength="30" />
    <datalist id="players">
      {#each players as p (p)}<option value={p}></option>{/each}
    </datalist>
  </label>
</section>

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
      <span>{rank === 1 && filtered.length > 1 ? '🏅 Neue Bestzeit!' : `Platz ${rank} von ${filtered.length}`}</span>
      <button class="ghost small" onclick={discard}>Verwerfen</button>
    </div>
  {/if}
</div>

<section class="card">
  <div class="row" style="margin-bottom: .4rem">
    <h2 class="grow" style="margin: 0">{prefs.comboId ? comboLabel(prefs.comboId) : 'Alle Beys'}</h2>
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
          {#if prefs.view === 'best'}<span class="pos">{i + 1}.</span>{/if}
          <span class="ms">{formatTime(r.ms, 2)} s</span>
          <span class="grow small">
            {#if !prefs.comboId && r.comboId}<span>{comboLabel(r.comboId) || 'gelöschter Bey'}</span><br />{/if}
            <span class="muted">{r.player ? `${r.player} · ` : ''}{formatDate(r.createdAt)}</span>
          </span>
          <button class="icon ghost" title="Löschen" onclick={() => removeRun(r)}>🗑️</button>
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
  li .icon.ghost { border: none; }
  @keyframes pulse {
    50% { box-shadow: 0 0 0 16px #3ddc9722, 0 20px 50px #0008; }
  }
</style>
