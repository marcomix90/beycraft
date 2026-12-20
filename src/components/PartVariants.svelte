<script lang="ts">
  import { db } from '../lib/db';
  import { deletePartImage, moveImage } from '../lib/image';
  import type { Part, PartVariant } from '../lib/types';
  import { newVariantId, totalOwned, variantKey } from '../lib/variants';
  import PartImage from './PartImage.svelte';
  import PhotoControls from './PhotoControls.svelte';

  // Versions of the same part (e.g. colours of a ratchet), each with count and photo.
  let { part }: { part: Part } = $props();

  let newLabel = $state('');
  const variants = $derived(part.variants ?? []);

  /** Saves the variants; the part's owned count is their sum. */
  async function store(next: PartVariant[]) {
    await db.parts.update(part.id, next.length ? { variants: next, owned: totalOwned(next) } : { variants: undefined });
  }

  async function add(e: SubmitEvent) {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label) return;
    const first = variants.length === 0;
    // The first variant stands for the pieces counted so far and takes over the part's photo.
    const variant: PartVariant = { id: newVariantId(), label, owned: first ? Math.max(1, part.owned) : 1 };
    if (first) await moveImage(part.id, variantKey(part.id, variant.id));
    await store([...variants, variant]);
    newLabel = '';
  }

  const setOwned = (v: PartVariant, owned: number) =>
    store(variants.map((x) => (x.id === v.id ? { ...x, owned: Math.max(0, owned) } : x)));

  async function rename(v: PartVariant, label: string) {
    const trimmed = label.trim();
    if (trimmed && trimmed !== v.label) await store(variants.map((x) => (x.id === v.id ? { ...x, label: trimmed } : x)));
  }

  async function remove(v: PartVariant) {
    const last = variants.length === 1;
    const question = last
      ? `Ausführung „${v.label}“ entfernen? ${part.name} wird dann wieder ein einfaches Teil (Anzahl und Foto bleiben).`
      : `Ausführung „${v.label}“ mit Foto löschen?`;
    if (!confirm(question)) return;
    if (last) {
      await moveImage(variantKey(part.id, v.id), part.id);
      await db.parts.update(part.id, { variants: undefined, owned: v.owned });
    } else {
      await deletePartImage(variantKey(part.id, v.id));
      await store(variants.filter((x) => x.id !== v.id));
    }
  }
</script>

<section class="variants">
  <h3>Ausführungen</h3>
  {#if variants.length === 0}
    <p class="small muted">
      Habt ihr {part.name} in mehreren Farben? Lege für jede Ausführung einen Eintrag mit eigenem Foto an.
      Gespeicherte Beys bleiben dieselben – die Ausführung zählt nur in der Sammlung und beim Crafting.
    </p>
  {:else}
    <ul class="variant-list">
      {#each variants as v (v.id)}
        <li>
          <PartImage {part} variant={v.id} size={64} />
          <div class="fields">
            <div class="row">
              <input
                class="grow"
                value={v.label}
                maxlength="30"
                aria-label="Bezeichnung"
                onchange={(e) => rename(v, e.currentTarget.value)}
              />
              <button type="button" class="icon ghost" onclick={() => remove(v)} aria-label="Ausführung {v.label} löschen" title="Ausführung löschen">🗑️</button>
            </div>
            <div class="row">
              <div class="stepper" aria-label="Anzahl {v.label}">
                <button type="button" class="icon" onclick={() => setOwned(v, v.owned - 1)} aria-label="weniger">−</button>
                <span>{v.owned}×</span>
                <button type="button" class="icon" onclick={() => setOwned(v, v.owned + 1)} aria-label="mehr">+</button>
              </div>
              <span class="grow"></span>
              <PhotoControls id={variantKey(part.id, v.id)} compact />
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
  <form class="row" onsubmit={add}>
    <input class="grow" placeholder="z. B. rot" bind:value={newLabel} maxlength="30" required aria-label="Neue Ausführung" />
    <button type="submit">➕ Ausführung</button>
  </form>
</section>

<style>
  .variants { width: 100%; text-align: left; margin-top: 1.2rem; }
  .variants h3 { margin-bottom: .4rem; }
  .variant-list { list-style: none; margin: 0 0 .6rem; padding: 0; display: grid; gap: .5rem; }
  .variant-list li {
    display: flex;
    gap: .6rem;
    align-items: center;
    padding: .5rem;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--bg);
  }
  .fields { flex: 1; min-width: 0; display: grid; gap: .4rem; }
  .fields input { padding: .4rem .6rem; }
  .stepper { display: flex; align-items: center; gap: .3rem; }
  .stepper span { min-width: 2rem; text-align: center; font-variant-numeric: tabular-nums; }
  .stepper .icon { padding: .2rem .5rem; min-width: 2rem; }
  .fields .row { gap: .3rem; }
  .fields .ghost { border: none; padding: .3rem; }
  p { margin: 0 0 .6rem; }
</style>
