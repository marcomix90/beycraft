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

<button
  class="countdown-fab"
  class:playing
  onclick={toggle}
  aria-label={playing ? 'Countdown stoppen' : 'Countdown abspielen'}
  title="3, 2, 1 … Let it Rip!"
>
  {#if playing}<span class="stop" aria-hidden="true"></span>{:else}<span aria-hidden="true">📣</span>{/if}
</button>

<style>
  .countdown-fab {
    position: fixed;
    right: max(1rem, calc(50% - 320px + 1rem));
    bottom: calc(var(--nav-h) + 1rem + env(safe-area-inset-bottom));
    z-index: 9;
    width: 3.5rem;
    height: 3.5rem;
    border-radius: 50%;
    padding: 0;
    font-size: 1.5rem;
    background: linear-gradient(135deg, var(--accent), var(--accent-2));
    border: none;
    box-shadow: 0 6px 20px #0008;
  }
  .countdown-fab.playing { animation: pulse 1s ease-in-out infinite; }
  .stop { width: 1rem; height: 1rem; background: #1a0f10; border-radius: 3px; }
  @keyframes pulse {
    50% { box-shadow: 0 0 0 12px #ff4d6d33, 0 6px 20px #0008; }
  }
</style>
