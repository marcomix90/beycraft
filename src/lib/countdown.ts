// Countdown variants for the timetrial. Every variant shows the same texts; the timer
// starts at `ripAt`. All times are in milliseconds from the start of the countdown.

export interface Cue {
  text: string;
  at: number;
  /** Beep frequency (beep variant only). */
  beep?: number;
  /** Text for the speech synthesis (speech variant only). */
  speak?: string;
}

export interface CountdownProgram {
  id: string;
  label: string;
  cues: Cue[];
  ripAt: number;
  audio?: {
    url: string;
    /** Where playback starts in the file (skips the silence before the first word). */
    offset: number;
    gain: number;
  };
  beeps?: boolean;
  speech?: boolean;
}

const sound = (file: string) => `${import.meta.env.BASE_URL}sounds/${file}`;

/**
 * Builds a program from a recording. `marks` are the positions in the file where each
 * word starts (measured from the waveform); `rip` is the start of "Rip".
 */
function voice(id: string, label: string, file: string, marks: { start: number; words: number[]; rip: number }): CountdownProgram {
  const offset = marks.start;
  const texts = ['3', '2', '1', 'Let it'];
  return {
    id,
    label,
    cues: marks.words.map((at, i) => ({ text: texts[i], at: at - offset })),
    ripAt: marks.rip - offset,
    // The recordings are slightly clipped; a little less gain keeps the output clean.
    audio: { url: sound(file), offset, gain: 0.8 },
  };
}

export const VOICES: CountdownProgram[] = [
  voice('j', 'Stimme J', 'countdown-j.m4a', { start: 110, words: [140, 950, 1890, 2660], rip: 3390 }),
  voice('m', 'Stimme M', 'countdown-m.m4a', { start: 120, words: [150, 1370, 2660, 3970], rip: 5250 }),
];

export const BEEPS: CountdownProgram = {
  id: 'beeps',
  label: 'Pieptöne',
  beeps: true,
  cues: [
    { text: '3', at: 0, beep: 440 },
    { text: '2', at: 1000, beep: 440 },
    { text: '1', at: 2000, beep: 440 },
    { text: 'Let it', at: 3000, beep: 660 },
  ],
  ripAt: 3600,
};

export const SPEECH: CountdownProgram = {
  id: 'speech',
  label: 'Computerstimme',
  speech: true,
  cues: [
    { text: '3', at: 0, speak: 'Three' },
    { text: '2', at: 1000, speak: 'Two' },
    { text: '1', at: 2000, speak: 'One' },
    { text: 'Let it', at: 3000, speak: 'Let it rip!' },
  ],
  ripAt: 3600,
};

export const SILENT: CountdownProgram = { ...BEEPS, id: 'silent', label: 'Stumm', beeps: false };

export type CountdownChoice = 'random' | 'beeps' | 'speech' | 'silent' | string;

export const CHOICES: { id: CountdownChoice; label: string }[] = [
  { id: 'random', label: 'Zufällige Kinderstimme' },
  ...VOICES.map((v) => ({ id: v.id, label: v.label })),
  { id: 'beeps', label: BEEPS.label },
  { id: 'speech', label: SPEECH.label },
  { id: 'silent', label: SILENT.label },
];

export function programFor(choice: CountdownChoice, rand = Math.random): CountdownProgram {
  if (choice === 'random') return VOICES[Math.floor(rand() * VOICES.length)];
  return [...VOICES, BEEPS, SPEECH, SILENT].find((p) => p.id === choice) ?? BEEPS;
}
