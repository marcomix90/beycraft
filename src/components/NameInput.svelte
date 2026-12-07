<script lang="ts">
  // Free text field with a dropdown of known names. Typing filters the list;
  // new names are accepted as typed.
  let { value = $bindable(), suggestions, placeholder = 'Name', label = '' }: {
    value: string;
    suggestions: string[];
    placeholder?: string;
    label?: string;
  } = $props();

  let open = $state(false);
  let root: HTMLDivElement;

  const filtered = $derived.by(() => {
    const q = value.trim().toLowerCase();
    // Typed text equal to a name: show all names so the user can switch.
    if (!q || suggestions.some((s) => s.toLowerCase() === q)) return suggestions;
    return suggestions.filter((s) => s.toLowerCase().includes(q));
  });

  function choose(name: string) {
    value = name;
    open = false;
  }
</script>

<svelte:window onpointerdown={(e) => open && !root.contains(e.target as Node) && (open = false)} />

<div class="name-input" bind:this={root}>
  <input
    bind:value
    {placeholder}
    maxlength="30"
    autocomplete="off"
    aria-label={label || placeholder}
    oninput={() => (open = true)}
    onkeydown={(e) => {
      // First Escape only closes the list (and must not close a surrounding dialog).
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        open = false;
      }
    }}
  />
  {#if suggestions.length}
    <button
      type="button"
      class="toggle"
      aria-label="Vorhandene Namen anzeigen"
      aria-expanded={open}
      onclick={() => (open = !open)}
    >▾</button>
  {/if}
  {#if open && filtered.length}
    <ul class="menu" role="listbox">
      {#each filtered as name (name)}
        <li>
          <button type="button" role="option" aria-selected={name === value} class:selected={name === value} onclick={() => choose(name)}>
            {name}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .name-input { position: relative; display: flex; min-width: 0; }
  input { padding-right: 2.6rem; }
  .toggle {
    position: absolute;
    right: 1px;
    top: 1px;
    bottom: 1px;
    width: 2.5rem;
    padding: 0;
    border: none;
    border-left: 1px solid var(--border);
    border-radius: 0 9px 9px 0;
    background: var(--surface-2);
    color: var(--muted);
  }
  .menu {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    z-index: 5;
    margin: 0;
    padding: .25rem;
    list-style: none;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 10px;
    box-shadow: 0 10px 30px #0009;
    max-height: 14rem;
    overflow-y: auto;
  }
  .menu button {
    width: 100%;
    justify-content: flex-start;
    border: none;
    background: transparent;
    padding: .6rem .7rem;
  }
  .menu button.selected { color: var(--accent-2); font-weight: 600; }
  .menu button:hover { background: var(--surface); }
</style>
