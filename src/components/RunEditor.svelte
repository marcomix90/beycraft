<script lang="ts">
  import { playerNames } from '../lib/data';
  import { db } from '../lib/db';
  import { formatDate, formatTime } from '../lib/format';
  import type { TimeRun } from '../lib/types';
  import ArenaSelect from './ArenaSelect.svelte';
  import ComboSelect from './ComboSelect.svelte';
  import NameInput from './NameInput.svelte';
  import Sheet from './Sheet.svelte';

  // Correct bey, arena and player of a stored time.
  let { open = $bindable(), run }: { open: boolean; run: TimeRun | undefined } = $props();

  let comboId = $state<string | undefined>();
  let arenaId = $state<string | undefined>();
  let player = $state('');

  // Load the run's values each time the editor opens.
  $effect(() => {
    if (open && run) {
      comboId = run.comboId;
      arenaId = run.arenaId;
      player = run.player ?? '';
    }
  });

  async function save() {
    if (!run) return;
    // Dexie removes properties that are set to undefined.
    await db.runs.update(run.id, { comboId, arenaId: arenaId ?? run.arenaId, player: player.trim() || undefined });
    open = false;
  }

  async function remove() {
    if (run && confirm(`Zeit ${formatTime(run.ms, 2)} s löschen?`)) {
      await db.runs.delete(run.id);
      open = false;
    }
  }
</script>

<Sheet bind:open title="Zeit bearbeiten">
  {#if run}
    <div class="stack">
      <p class="time">{formatTime(run.ms, 2)} s <span class="small muted">· {formatDate(run.createdAt)}</span></p>
      <ComboSelect bind:value={comboId} />
      <ArenaSelect bind:value={arenaId} />
      <div>
        <span class="label">Spieler</span>
        <NameInput bind:value={player} suggestions={$playerNames ?? []} label="Spieler" />
      </div>
      <div class="row">
        <button type="button" class="danger" onclick={remove}>🗑️ Löschen</button>
        <button type="button" class="primary grow" onclick={save}>Speichern</button>
      </div>
    </div>
  {/if}
</Sheet>

<style>
  .time { font-size: 1.6rem; font-weight: 800; margin: 0; font-variant-numeric: tabular-nums; }
  .label { display: block; font-size: .8rem; color: var(--muted); margin-bottom: .3rem; }
</style>
