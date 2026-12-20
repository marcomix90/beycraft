<script lang="ts">
  import { PART_LABEL } from '../lib/combo';
  import { wikiUrl } from '../lib/image';
  import type { Part } from '../lib/types';
  import PartImage from './PartImage.svelte';
  import PhotoControls from './PhotoControls.svelte';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(), part }: { open: boolean; part: Part | undefined } = $props();
</script>

<Sheet bind:open title={part?.name ?? ''}>
  {#if part}
    <div class="detail">
      <PartImage {part} size={200} />
      <p class="muted small">
        {PART_LABEL[part.type]}{part.abbr ? ` · Kürzel ${part.abbr}` : ''}
      </p>
      <PhotoControls id={part.id}>
        {#snippet extra()}
          <a class="btn" href={wikiUrl(part)} target="_blank" rel="noopener noreferrer">🔎 Im Beyblade-Wiki nachschlagen</a>
        {/snippet}
      </PhotoControls>
      <p class="small muted tip">
        Tipp: Teil mittig und formatfüllend auf hellem oder einfarbigem Untergrund fotografieren.
        Das Foto wird quadratisch zugeschnitten und nur auf diesem Gerät gespeichert.
      </p>
    </div>
  {/if}
</Sheet>

<style>
  .detail { display: flex; flex-direction: column; align-items: center; text-align: center; }
  .detail > p { margin: .6rem 0 0; }
  .tip { margin-top: 1rem !important; }
</style>
