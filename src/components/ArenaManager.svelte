<script lang="ts">
  import { activeArenas, newArenaId } from '../lib/arena';
  import { arenas, runs, tournaments } from '../lib/data';
  import { db } from '../lib/db';
  import { deletePartImage } from '../lib/image';
  import type { Arena } from '../lib/types';
  import ArenaImage from './ArenaImage.svelte';
  import PhotoControls from './PhotoControls.svelte';
  import Sheet from './Sheet.svelte';

  let newName = $state('');
  let detailOpen = $state(false);
  let detailId = $state<string | null>(null);
  let rename = $state('');

  const all = $derived($arenas ?? []);
  const sorted = $derived([...activeArenas(all), ...all.filter((a) => a.archived)]);
  const detail = $derived(all.find((a) => a.id === detailId));
  const activeCount = $derived(activeArenas(all).length);

  // Where an arena is used; used arenas can only be archived, not deleted.
  const usage = $derived.by(() => {
    const count = new Map<string, { runs: number; tournaments: number }>();
    const entry = (id: string) => count.get(id) ?? (count.set(id, { runs: 0, tournaments: 0 }), count.get(id)!);
    for (const r of $runs ?? []) entry(r.arenaId).runs++;
    for (const t of $tournaments ?? []) {
      const ids = new Set([t.arenaId, ...t.rounds.flat().map((m) => m.arenaId)].filter(Boolean) as string[]);
      ids.forEach((id) => entry(id).tournaments++);
    }
    return count;
  });
  const isUsed = (id: string) => !!usage.get(id) && (usage.get(id)!.runs > 0 || usage.get(id)!.tournaments > 0);
  function usageText(id: string) {
    const u = usage.get(id) ?? { runs: 0, tournaments: 0 };
    return `${u.runs} ${u.runs === 1 ? 'Zeit' : 'Zeiten'} · ${u.tournaments} ${u.tournaments === 1 ? 'Turnier' : 'Turniere'}`;
  }

  function open(a: Arena) {
    detailId = a.id;
    rename = a.name;
    detailOpen = true;
  }

  async function add(e: SubmitEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    await db.arenas.add({ id: newArenaId(), name, createdAt: Date.now() });
    newName = '';
  }

  async function saveName() {
    const name = rename.trim();
    if (detail && name && name !== detail.name) await db.arenas.update(detail.id, { name });
  }

  async function toggleArchived() {
    if (!detail) return;
    if (!detail.archived && activeCount <= 1) {
      alert('Mindestens eine Arena muss aktiv bleiben.');
      return;
    }
    await db.arenas.update(detail.id, { archived: !detail.archived });
  }

  async function remove() {
    if (!detail || !confirm(`Arena „${detail.name}“ löschen?`)) return;
    await db.arenas.delete(detail.id);
    await deletePartImage(detail.id);
    detailOpen = false;
  }
</script>

<section class="card">
  <ul class="list">
    {#each sorted as a (a.id)}
      <li class:archived={a.archived}>
        <button class="row-button" onclick={() => open(a)} aria-label="{a.name} bearbeiten">
          <ArenaImage arena={a} size={52} />
          <span class="grow">
            <span class="name">{a.name}</span>
            <span class="small muted">
              {usageText(a.id)}{a.archived ? ' · nicht mehr verwendet' : ''}
            </span>
          </span>
          <span class="edit" aria-hidden="true">✏️</span>
        </button>
      </li>
    {/each}
  </ul>
</section>

<section class="card">
  <h2>Neue Arena</h2>
  <form class="row" onsubmit={add}>
    <input class="grow" placeholder="Name der Arena" bind:value={newName} maxlength="50" required aria-label="Name der Arena" />
    <button type="submit">➕ Hinzufügen</button>
  </form>
</section>

<Sheet bind:open={detailOpen} title="Arena bearbeiten">
  {#if detail}
    <div class="detail">
      <ArenaImage arena={detail} size={200} />
      <label class="field" style="width: 100%; margin-top: 1rem; text-align: left">
        <span>Name</span>
        <input bind:value={rename} maxlength="50" onchange={saveName} onblur={saveName} />
      </label>
      <PhotoControls id={detail.id}>
        {#snippet extra()}
          <button type="button" onclick={toggleArchived}>
            {detail.archived ? '↩️ Wieder verwenden' : '📦 Nicht mehr verwenden'}
          </button>
          {#if !isUsed(detail.id)}
            <button type="button" class="danger" onclick={remove}>🗑️ Arena löschen</button>
          {/if}
        {/snippet}
      </PhotoControls>
      <p class="small muted tip">
        {#if isUsed(detail.id)}
          Diese Arena wird in Zeiten oder Turnieren verwendet und kann deshalb nicht gelöscht werden.
          „Nicht mehr verwenden“ blendet sie bei neuen Zeiten und Turnieren aus.
        {:else}
          Tipp: Arena von oben fotografieren. Das Foto wird rund zugeschnitten angezeigt und nur auf diesem Gerät gespeichert.
        {/if}
      </p>
    </div>
  {/if}
</Sheet>

<style>
  .list > li { padding: 0; }
  .row-button {
    width: 100%;
    justify-content: flex-start;
    gap: .7rem;
    border: none;
    background: transparent;
    padding: .6rem .2rem;
    text-align: left;
    border-radius: 0;
  }
  .row-button .grow { display: flex; flex-direction: column; }
  .name { font-weight: 600; }
  .edit { opacity: .5; font-size: .85rem; }
  li.archived { opacity: .55; }
  .detail { display: flex; flex-direction: column; align-items: center; text-align: center; }
  .tip { margin-top: 1rem; }
</style>
