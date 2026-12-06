import { describe, expect, it } from 'vitest';
import { partsName, randomDeck, randomSelection } from './combo';
import type { Part } from './types';

const part = (id: string, type: Part['type'], name: string, abbr?: string): Part =>
  ({ id, type, name, abbr, owned: 1 });

const pool: Part[] = [
  part('b1', 'blade', 'Dran Sword'), part('b2', 'blade', 'Hells Scythe'), part('b3', 'blade', 'Wizard Arrow'),
  part('r1', 'ratchet', '3-60'), part('r2', 'ratchet', '4-60'), part('r3', 'ratchet', '5-60'),
  part('t1', 'bit', 'Flat', 'F'), part('t2', 'bit', 'Taper', 'T'), part('t3', 'bit', 'Ball', 'B'),
];
const byId = new Map(pool.map((p) => [p.id, p]));

describe('partsName', () => {
  it('uses the standard notation', () => {
    expect(partsName({ blade: 'b1', ratchet: 'r1', bit: 't1' }, byId)).toBe('Dran Sword 3-60F');
  });
  it('shows placeholders for missing parts', () => {
    expect(partsName({ blade: null, ratchet: 'r1', bit: null }, byId)).toBe('? 3-60');
  });
});

describe('randomSelection', () => {
  it('keeps locked slots', () => {
    const sel = randomSelection(
      { blade: 'b1', ratchet: null, bit: null },
      { blade: true, ratchet: false, bit: false },
      pool,
    );
    expect(sel.blade).toBe('b1');
    expect(sel.ratchet).toMatch(/^r/);
    expect(sel.bit).toMatch(/^t/);
  });
  it('returns null when a slot has no parts', () => {
    const sel = randomSelection(
      { blade: null, ratchet: null, bit: null },
      { blade: false, ratchet: false, bit: false },
      pool.filter((p) => p.type !== 'bit'),
    );
    expect(sel.bit).toBeNull();
  });
});

describe('randomDeck', () => {
  it('uses every part at most once', () => {
    const deck = randomDeck(pool, 3)!;
    expect(deck).toHaveLength(3);
    for (const key of ['blade', 'ratchet', 'bit'] as const) {
      expect(new Set(deck.map((s) => s[key])).size).toBe(3);
    }
  });
  it('returns null if parts are missing', () => {
    expect(randomDeck(pool.slice(1), 3)).toBeNull();
  });
});
