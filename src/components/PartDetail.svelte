<script lang="ts">
  import { PART_LABEL } from '../lib/combo';
  import { deletePartImage, savePartImage, wikiUrl } from '../lib/image';
  import { imageUrls } from '../lib/images.svelte';
  import type { Part } from '../lib/types';
  import PartImage from './PartImage.svelte';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(), part }: { open: boolean; part: Part | undefined } = $props();

  let busy = $state(false);
  let error = $state('');
  let cameraInput: HTMLInputElement;
  let galleryInput: HTMLInputElement;

  const hasImage = $derived(part ? imageUrls.has(part.id) : false);

  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !part) return;
    busy = true;
    error = '';
    try {
      await savePartImage(part.id, file);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function remove() {
    if (part && confirm('Foto löschen?')) await deletePartImage(part.id);
  }
</script>

<Sheet bind:open title={part?.name ?? ''}>
  {#if part}
    <div class="detail">
      <PartImage {part} size={200} />
      <p class="muted small">
        {PART_LABEL[part.type]}{part.abbr ? ` · Kürzel ${part.abbr}` : ''}
      </p>

      <div class="actions">
        <button class="primary" disabled={busy} onclick={() => cameraInput.click()}>
          📷 {hasImage ? 'Neues Foto' : 'Foto aufnehmen'}
        </button>
        <button disabled={busy} onclick={() => galleryInput.click()}>🖼️ Aus Galerie</button>
        {#if hasImage}
          <button class="danger" disabled={busy} onclick={remove}>Foto löschen</button>
        {/if}
        <a class="btn" href={wikiUrl(part)} target="_blank" rel="noopener noreferrer">🔎 Im Beyblade-Wiki nachschlagen</a>
      </div>
      {#if busy}<p class="small muted">Verarbeite Bild …</p>{/if}
      {#if error}<p class="small" style="color: #ff8fa3">{error}</p>{/if}
      <p class="small muted tip">
        Tipp: Teil mittig und formatfüllend auf hellem oder einfarbigem Untergrund fotografieren.
        Das Foto wird quadratisch zugeschnitten und nur auf diesem Gerät gespeichert.
      </p>
    </div>
  {/if}
  <input bind:this={cameraInput} type="file" accept="image/*" capture="environment" hidden onchange={onFile} />
  <input bind:this={galleryInput} type="file" accept="image/*" hidden onchange={onFile} />
</Sheet>

<style>
  .detail { display: flex; flex-direction: column; align-items: center; text-align: center; }
  .detail > p { margin: .6rem 0 0; }
  .actions { display: grid; gap: .5rem; width: 100%; margin-top: 1rem; }
  .tip { margin-top: 1rem !important; }
</style>
