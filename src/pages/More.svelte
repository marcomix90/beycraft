<script lang="ts">
  import { comboName } from '../lib/combo';
  import { combos, parts, runs, tournaments } from '../lib/data';
  import { exportData, importData, resetAll } from '../lib/db';
  import { formatTime } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import { statsByCombo } from '../lib/stats';
  import { CHOICES, VOICES, programFor } from '../lib/countdown';
  import { loadSound, playSound, unlockAudio } from '../lib/feedback';

  let stopPreview = () => {};

  async function preview(id: string) {
    unlockAudio();
    const audio = programFor(id).audio;
    if (!audio) return;
    stopPreview();
    stopPreview = playSound(await loadSound(audio.url), audio.offset, audio.gain).stop;
  }

  let status = $state('');
  let fileInput: HTMLInputElement;

  const byId = $derived(new Map(($parts ?? []).map((p) => [p.id, p])));
  const comboById = $derived(new Map(($combos ?? []).map((c) => [c.id, c])));
  const stats = $derived(statsByCombo($combos ?? [], $runs ?? [], $tournaments ?? []));
  const label = (id: string) => {
    const c = comboById.get(id);
    return c ? comboName(c, byId) : '?';
  };

  async function download() {
    const data = await exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `beycraft-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    status = 'Sicherung heruntergeladen.';
  }

  async function upload(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm('Alle aktuellen Daten werden durch die Sicherung ersetzt. Fortfahren?')) return;
      await importData(data);
      status = 'Sicherung wiederhergestellt.';
    } catch (err) {
      status = `Import fehlgeschlagen: ${err instanceof Error ? err.message : err}`;
    } finally {
      fileInput.value = '';
    }
  }

  async function reset() {
    if (!confirm('Wirklich ALLE Daten löschen (Sammlung, Beys, Zeiten, Turniere)?')) return;
    await resetAll();
    location.reload();
  }
</script>

<h1>Statistik</h1>

<section class="card">
  <h2>Bey-Rangliste</h2>
  {#if stats.length === 0}
    <p class="empty">Noch keine Daten. Wähle bei Turnieren oder im Timetrial einen gespeicherten Bey aus.</p>
  {:else}
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Bey</th>
            <th title="Turniersiege">🏆</th>
            <th title="Gewonnene Matches">Matches</th>
            <th title="Beste Zeit">Best</th>
            <th title="Durchschnittszeit">Ø</th>
          </tr>
        </thead>
        <tbody>
          {#each stats as s (s.comboId)}
            <tr>
              <td>{label(s.comboId)}</td>
              <td class="num">{s.titles}</td>
              <td class="num">{s.matchWins}<span class="muted small"> / {s.tournaments}T</span></td>
              <td class="num">{s.runs ? formatTime(s.bestMs) : '–'}</td>
              <td class="num">{s.runs ? formatTime(s.avgMs) : '–'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="small muted" style="margin: .6rem 0 0">Zeiten in Sekunden. „T“ = Anzahl Turniere.</p>
  {/if}
</section>

<h1>Einstellungen</h1>

<section class="card stack">
  <h2>Countdown</h2>
  {#each CHOICES as choice (choice.id)}
    <div class="row">
      <label class="check grow">
        <input type="radio" name="countdown" value={choice.id} bind:group={settings.countdown} />
        {choice.label}
      </label>
      {#if VOICES.some((v) => v.id === choice.id)}
        <button class="icon ghost" style="padding: .15rem .6rem" onclick={() => preview(choice.id)} aria-label="{choice.label} anhören">▶</button>
      {/if}
    </div>
  {/each}
  <label class="check" style="margin-top: .8rem"><input type="checkbox" bind:checked={settings.vibrate} /> Vibration</label>
</section>

<section class="card stack">
  <h2>Daten</h2>
  <p class="small muted">Alle Daten liegen nur auf diesem Gerät. Erstelle regelmäßig eine Sicherung, um sie auf ein anderes Gerät zu übertragen oder Verlust zu vermeiden.</p>
  <button class="full" onclick={download}>⬇️ Sicherung exportieren</button>
  <button class="full" onclick={() => fileInput.click()}>⬆️ Sicherung importieren</button>
  <input bind:this={fileInput} type="file" accept="application/json,.json" hidden onchange={upload} />
  <button class="danger full" onclick={reset}>Alle Daten löschen</button>
  {#if status}<p class="small center" style="margin: 0">{status}</p>{/if}
</section>

<p class="small muted center">
  Beycraft v{__APP_VERSION__} · Inoffizielles Fan-Projekt.<br />
  Beyblade ist eine Marke von Takara Tomy / Hasbro. Keine Verbindung zu den Rechteinhabern.
</p>

<style>
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: .9rem; }
  th, td { padding: .5rem .3rem; border-bottom: 1px solid var(--border); text-align: left; }
  th { color: var(--muted); font-weight: 600; font-size: .8rem; }
  td.num, th:not(:first-child) { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  tr:last-child td { border-bottom: none; }
</style>
