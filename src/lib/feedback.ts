// Sound, speech and vibration for the countdown.

let ctx: AudioContext | undefined;

/** Creating the context is allowed any time; it only starts playing after a user gesture. */
function audio(): AudioContext {
  ctx ??= new AudioContext();
  return ctx;
}

/** Must be called from a user gesture once, so mobile browsers allow audio. */
export function unlockAudio() {
  const c = audio();
  if (c.state === 'suspended') void c.resume();
}

export function beep(frequency: number, duration = 0.15) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.15, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

// ---------- Recorded sounds ----------

const buffers = new Map<string, Promise<AudioBuffer>>();

/** Fetches and decodes a sound once; later calls reuse the result. */
export function loadSound(url: string): Promise<AudioBuffer> {
  let p = buffers.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.arrayBuffer();
      })
      .then((data) => audio().decodeAudioData(data));
    p.catch(() => buffers.delete(url)); // allow a retry later
    buffers.set(url, p);
  }
  return p;
}

export interface Playback {
  /** performance.now() value at which the first sample after `offset` is heard. */
  heardAt: number;
  stop: () => void;
  /** Resolves when playback has finished or was stopped. */
  ended: Promise<void>;
}

/**
 * Plays a decoded sound starting `offset` ms into the file. Starting slightly in the
 * future lets us know exactly when it will be heard, independent of timer jitter.
 */
export function playSound(buffer: AudioBuffer, offset: number, gain = 1): Playback {
  const c = audio();
  const when = c.currentTime + 0.06;
  const source = c.createBufferSource();
  const volume = c.createGain();
  source.buffer = buffer;
  volume.gain.value = gain;
  source.connect(volume).connect(c.destination);

  // "ended" normally comes from the audio engine. If audio output stalls (another app
  // takes over the sound, a busy device), that event may never fire: then the end is
  // assumed shortly after the recording's length, so nothing waits forever.
  let finish!: () => void;
  const ended = new Promise<void>((resolve) => (finish = resolve));
  const lengthMs = (buffer.duration - offset / 1000) * 1000;
  const fallback = window.setTimeout(() => finish(), lengthMs + 1500);
  void ended.then(() => clearTimeout(fallback));
  source.onended = () => finish();

  source.start(when, offset / 1000);
  return {
    heardAt: contextToPerformanceTime(c, when),
    ended,
    stop: () => {
      try { source.stop(); } catch { /* already stopped */ }
      finish();
    },
  };
}

/** Converts an AudioContext time (s) to performance.now() time (ms), including output latency. */
function contextToPerformanceTime(c: AudioContext, time: number): number {
  const ts = c.getOutputTimestamp?.();
  if (ts?.performanceTime && ts.contextTime) {
    return ts.performanceTime + (time - ts.contextTime) * 1000;
  }
  const latency = c.outputLatency || c.baseLatency || 0;
  return performance.now() + (time - c.currentTime + latency) * 1000;
}

// ---------- Speech, vibration, wake lock ----------

export function say(text: string) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 1.3;
  speechSynthesis.speak(u);
}

export function vibrate(pattern: number | number[]) {
  navigator.vibrate?.(pattern);
}

/** Keeps the screen on while a run is in progress (if supported). */
export async function keepAwake(): Promise<() => void> {
  try {
    const lock = await navigator.wakeLock?.request('screen');
    return () => void lock?.release();
  } catch {
    return () => {};
  }
}
