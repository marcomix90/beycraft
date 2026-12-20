<script lang="ts">
  import { onDestroy } from 'svelte';
  import { programFor } from '../lib/countdown';
  import { loadSound, playSound, unlockAudio } from '../lib/feedback';

  // Floating button that plays a random recorded countdown (no timing involved).
  let playing = $state(false);
  let stop = () => {};

  async function toggle() {
    unlockAudio();
    if (playing) {
      stop();
      return;
    }
    const audio = programFor('random').audio!;
    playing = true;
    try {
      const playback = playSound(await loadSound(audio.url), audio.offset, audio.gain);
      stop = playback.stop;
      await playback.ended;
    } catch {
      // Recording not available (e.g. offline before first load): nothing to play.
    } finally {
      playing = false;
      stop = () => {};
    }
  }

  onDestroy(() => stop());
</script>

<!-- Wide bar right above the navigation: easy to hit with the thumb, used often. -->
<button
  class="countdown-bar"
  class:playing
  onclick={toggle}
  aria-label={playing ? 'Countdown stoppen' : 'Countdown abspielen'}
  title="3, 2, 1 … Let it Rip!"
>
  {#if playing}
    <span class="stop" aria-hidden="true"></span><span>Stopp</span>
  {:else}
    <span class="icon" aria-hidden="true">📣</span><span>3, 2, 1 … Let it Rip!</span>
  {/if}
</button>

<style>
  .countdown-bar {
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(var(--nav-h) + .75rem + env(safe-area-inset-bottom));
    z-index: 9;
    width: min(calc(100% - 2rem), 608px);
    height: 4.25rem;
    border-radius: 18px;
    border: none;
    gap: .7rem;
    font-size: 1.25rem;
    font-weight: 800;
    color: #1a0f10;
    background: linear-gradient(135deg, var(--accent), var(--accent-2));
    box-shadow: 0 8px 24px #000a;
  }
  .countdown-bar:active:not(:disabled) { transform: translateX(-50%) scale(.98); }
  .icon { font-size: 1.8rem; }
  .countdown-bar.playing { animation: pulse 1s ease-in-out infinite; }
  .stop { width: 1.1rem; height: 1.1rem; background: #1a0f10; border-radius: 3px; }
  @keyframes pulse {
    50% { box-shadow: 0 0 0 10px #ff4d6d33, 0 8px 24px #000a; }
  }
</style>
