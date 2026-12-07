// Device-local preferences (not part of the backup).

interface Settings {
  /** Countdown variant, see countdown.ts. */
  countdown: string;
  vibrate: boolean;
  ownedOnly: boolean;
  lastPlayer: string;
}

const KEY = 'beycraft-settings';
const defaults: Settings = { countdown: 'random', vibrate: true, ownedOnly: true, lastPlayer: '' };

function load(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return defaults;
  }
}

export const settings = $state<Settings>(load());

$effect.root(() => {
  $effect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
  });
});
