<script lang="ts">
  import { useRegisterSW } from 'virtual:pwa-register/svelte';
  import { route } from './lib/router.svelte';
  import Craft from './pages/Craft.svelte';
  import Collection from './pages/Collection.svelte';
  import Timetrial from './pages/Timetrial.svelte';
  import Tournaments from './pages/Tournaments.svelte';
  import TournamentView from './pages/TournamentView.svelte';
  import More from './pages/More.svelte';
  import collectionIcon from './assets/collection.svg';

  const { needRefresh, updateServiceWorker } = useRegisterSW();

  // Icons only (easy for kids); the label is kept for screen readers and as tooltip.
  const tabs: { path: string; label: string; icon?: string; image?: string }[] = [
    { path: 'craft', label: 'Craft', icon: '🛠️' },
    { path: 'collection', label: 'Sammlung', image: collectionIcon },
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

<nav aria-label="Hauptmenü">
  {#each tabs as tab (tab.path)}
    <a
      href="#/{tab.path}"
      class:active={section === tab.path}
      aria-current={section === tab.path ? 'page' : undefined}
      aria-label={tab.label}
      title={tab.label}
    >
      <span class="icon" aria-hidden="true">
        {#if tab.image}<img src={tab.image} alt="" draggable="false" />{:else}{tab.icon}{/if}
      </span>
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
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  /* Big icons; the current page gets a coloured pill and a bar on top. */
  nav .icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3.6rem;
    height: 3.2rem;
    border-radius: 16px;
    font-size: 2.1rem;
    line-height: 1;
    opacity: .55;
    transition: opacity .15s, transform .15s, background .15s;
  }
  nav .icon img { width: 2.6rem; height: 2.6rem; display: block; }
  nav a:active .icon { transform: scale(.92); }
  nav a.active .icon {
    opacity: 1;
    background: var(--surface-2);
    box-shadow: inset 0 0 0 1px var(--border);
    transform: scale(1.06);
  }
  nav a.active::before {
    content: '';
    position: absolute;
    top: 0;
    left: 30%;
    right: 30%;
    height: 3px;
    border-radius: 0 0 3px 3px;
    background: linear-gradient(90deg, var(--accent), var(--accent-2));
  }
</style>
