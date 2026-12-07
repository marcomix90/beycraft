<script lang="ts">
  import type { Snippet } from 'svelte';

  // Bottom sheet built on <dialog>: focus trap, Escape and backdrop handling come for free.
  let { open = $bindable(), title, children }: {
    open: boolean;
    title: string;
    children: Snippet;
  } = $props();

  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  onclose={() => (open = false)}
  onclick={(e) => e.target === dialog && (open = false)}
>
  <div class="sheet">
    <header>
      <h2>{title}</h2>
      <button type="button" class="icon ghost" onclick={() => (open = false)} aria-label="Schließen">✕</button>
    </header>
    {#if open}{@render children()}{/if}
  </div>
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    margin: auto auto 0;
    width: 100%;
    max-width: 640px;
    max-height: 85dvh;
    background: transparent;
    color: var(--text);
  }
  dialog::backdrop { background: #000a; backdrop-filter: blur(2px); }
  dialog[open] { animation: up .18s ease-out; }
  .sheet {
    background: var(--surface);
    border: 1px solid var(--border);
    border-bottom: none;
    border-radius: 18px 18px 0 0;
    padding: .8rem 1rem calc(1rem + env(safe-area-inset-bottom));
    max-height: 85dvh;
    overflow-y: auto;
  }
  header {
    display: flex;
    align-items: center;
    position: sticky;
    top: -.8rem;
    background: var(--surface);
    padding: .4rem 0;
    margin-top: -.4rem;
    z-index: 1;
  }
  header h2 { flex: 1; margin: 0; }
  header .icon { border: none; }
  @keyframes up { from { transform: translateY(40px); opacity: 0; } }
</style>
