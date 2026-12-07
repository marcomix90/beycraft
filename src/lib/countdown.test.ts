import { describe, expect, it } from 'vitest';
import { BEEPS, CHOICES, VOICES, programFor } from './countdown';

describe('countdown programs', () => {
  it.each([...VOICES, BEEPS])('$id: cues are ordered and end before Rip', (p) => {
    expect(p.cues.map((c) => c.text)).toEqual(['3', '2', '1', 'Let it']);
    const times = p.cues.map((c) => c.at);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times[0]).toBeGreaterThanOrEqual(0);
    expect(p.ripAt).toBeGreaterThan(times[times.length - 1]);
  });

  it('picks a recorded voice for "random"', () => {
    expect(programFor('random', () => 0)).toBe(VOICES[0]);
    expect(programFor('random', () => 0.99)).toBe(VOICES[VOICES.length - 1]);
  });

  it('resolves every choice and falls back to beeps', () => {
    for (const c of CHOICES.filter((c) => c.id !== 'random')) expect(programFor(c.id).id).toBe(c.id);
    expect(programFor('unknown')).toBe(BEEPS);
  });
});
