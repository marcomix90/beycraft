<script lang="ts">
  import { PART_LABEL } from '../lib/combo';
  import { wikiUrl } from '../lib/image';
  import type { Part } from '../lib/types';
  import { VARIANT_TYPES } from '../lib/variants';
  import PartImage from './PartImage.svelte';
  import PartVariants from './PartVariants.svelte';
  import PhotoControls from './PhotoControls.svelte';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(), part }: { open: boolean; part: Part | undefined } = $props();

  const hasVariants = $derived(!!part?.variants?.length);
</script>

{#snippet wiki(p: Part)}
  <a class="btn" href={wikiUrl(p)} target="_blank" rel="noopener noreferrer">🔎 Im Beyblade-Wiki nachschlagen</a>
{/snippet}

<Sheet bind:open title={part?.name ?? ''}>
  {#if part}
    <div class="detail">
      <PartImage {part} size={200} />
      <p class="muted small">
        {PART_LABEL[part.type]}{part.abbr ? ` · Kürzel ${part.abbr}` : ''}
      </p>
      {#if hasVariants}
        <!-- With variants every variant has its own photo (see below). -->
        <div class="actions">{@render wiki(part)}</div>
      {:else}
        <PhotoControls id={part.id}>
          {#snippet extra()}{@render wiki(part)}{/snippet}
        </PhotoControls>
      {/if}
      {#if VARIANT_TYPES.includes(part.type)}
        <PartVariants {part} />
      {/if}
      <p class="small muted tip">
        Tipp: Bilder aus dem Wiki speichern und über „Aus Galerie“ einfügen. Das ganze Bild bleibt erhalten,
        leere Ränder werden automatisch entfernt. Fotos werden nur auf diesem Gerät gespeichert.
      </p>
    </div>
  {/if}
</Sheet>

<style>
  .detail { display: flex; flex-direction: column; align-items: center; text-align: center; }
  .detail > p { margin: .6rem 0 0; }
  .actions { display: grid; gap: .5rem; width: 100%; margin-top: 1rem; }
  .tip { margin-top: 1rem !important; }
</style>
