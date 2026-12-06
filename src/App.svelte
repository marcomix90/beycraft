<script lang="ts">
  import { useRegisterSW } from 'virtual:pwa-register/svelte';
  import { route } from './lib/router.svelte';
  import Craft from './pages/Craft.svelte';
  import Collection from './pages/Collection.svelte';
  import Timetrial from './pages/Timetrial.svelte';
  import Tournaments from './pages/Tournaments.svelte';
  import TournamentView from './pages/TournamentView.svelte';
  import More from './pages/More.svelte';

  const { needRefresh, updateServiceWorker } = useRegisterSW();

  const tabs = [
    { path: 'craft', label: 'Craft', icon: '⚙️' },
    { path: 'collection', label: 'Sammlung', icon: '🧰' },
    { path: 'timetrial', label: 'Timer', icon: '⏱️' },
    { path: 'tournament', label: 'Turnier', icon: '🏆' },
    { path: 'more', label: 'Mehr', icon: '📊' },
  ];

  const section = $derived(route.parts[0] ?? 'craft');
</script>

<main>
  {#if section === 'collection'}
    <Collection />
  {:else if section === 'timetrial'}
    <Timetrial />
  {:else if section === 'tournament' && route.parts[1]}
    {#key route.parts[1]}
      <TournamentView id={route.parts[1]} />
    {/key}
  {:else if section === 'tournament'}
    <Tournaments />
  {:else if section === 'more'}
    <More />
  {:else}
    <Craft />
  {/if}
</main>

{#if $needRefresh}
  <div class="toast" role="status">
    <span>Neue Version verfügbar.</span>
    <button class="primary" onclick={() => updateServiceWorker(true)}>Aktualisieren</button>
  </div>
{/if}

<nav>
  {#each tabs as tab (tab.path)}
    <a href="#/{tab.path}" class:active={section === tab.path} aria-current={section === tab.path ? 'page' : undefined}>
      <span class="icon" aria-hidden="true">{tab.icon}</span>
      <span>{tab.label}</span>
    </a>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    inset: auto 0 0 0;
    height: calc(var(--nav-h) + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
    display: flex;
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    backdrop-filter: blur(10px);
    border-top: 1px solid var(--border);
    z-index: 10;
  }
  nav a {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-size: .72rem;
    color: var(--muted);
    text-decoration: none;
  }
  nav a .icon { font-size: 1.3rem; filter: grayscale(1); opacity: .7; }
  nav a.active { color: var(--text); font-weight: 600; }
  nav a.active .icon { filter: none; opacity: 1; }
</style>
