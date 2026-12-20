<script lang="ts">
  import type { Snippet } from 'svelte';
  import { deletePartImage, savePartImage } from '../lib/image';
  import { imageUrls } from '../lib/images.svelte';

  // Take, pick or delete the photo stored under `id` (part id or arena id).
  let { id, extra }: { id: string; extra?: Snippet } = $props();

  let busy = $state(false);
  let error = $state('');
  let cameraInput: HTMLInputElement;
  let galleryInput: HTMLInputElement;

  const hasImage = $derived(imageUrls.has(id));

  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    busy = true;
    error = '';
    try {
      await savePartImage(id, file);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function remove() {
    if (confirm('Foto löschen?')) await deletePartImage(id);
  }
</script>

<div class="actions">
  <button type="button" class="primary" disabled={busy} onclick={() => cameraInput.click()}>
    📷 {hasImage ? 'Neues Foto' : 'Foto aufnehmen'}
  </button>
  <button type="button" disabled={busy} onclick={() => galleryInput.click()}>🖼️ Aus Galerie</button>
  {#if hasImage}
    <button type="button" class="danger" disabled={busy} onclick={remove}>Foto löschen</button>
  {/if}
  {@render extra?.()}
</div>
{#if busy}<p class="small muted">Verarbeite Bild …</p>{/if}
{#if error}<p class="small" style="color: #ff8fa3">{error}</p>{/if}
<input bind:this={cameraInput} type="file" accept="image/*" capture="environment" hidden onchange={onFile} />
<input bind:this={galleryInput} type="file" accept="image/*" hidden onchange={onFile} />

<style>
  .actions { display: grid; gap: .5rem; width: 100%; margin-top: 1rem; }
  p { margin: .6rem 0 0; }
</style>
