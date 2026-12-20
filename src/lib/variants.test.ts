import { describe, expect, it } from 'vitest';
import { defaultVariant, imageKeyFor, pickVariant, totalOwned, variantKey } from './variants';
import type { Part } from './types';

const ratchet: Part = {
  id: 'ratchet:3-60', type: 'ratchet', name: '3-60', owned: 3,
  variants: [
    { id: 'red', label: 'rot', owned: 2 },
    { id: 'blk', label: 'schwarz', owned: 1 },
    { id: 'blu', label: 'blau', owned: 0 },
  ],
};
const plain: Part = { id: 'ratchet:4-60', type: 'ratchet', name: '4-60', owned: 1 };

describe('variants', () => {
  it('sums the owned count', () => {
    expect(totalOwned(ratchet.variants!)).toBe(3);
    expect(totalOwned([{ id: 'x', label: 'x', owned: -2 }])).toBe(0);
  });

  it('default: first owned variant, or first at all', () => {
    expect(defaultVariant(ratchet)).toBe('red');
    const noneOwned = { ...ratchet, variants: ratchet.variants!.map((v) => ({ ...v, owned: 0 })) };
    expect(defaultVariant(noneOwned)).toBe('red');
    expect(defaultVariant(plain)).toBeNull();
    expect(defaultVariant(undefined)).toBeNull();
  });

  it('random: only owned variants when ownedOnly', () => {
    const seen = new Set(Array.from({ length: 50 }, (_, i) => pickVariant(ratchet, true, () => (i % 10) / 10)));
    expect(seen).toEqual(new Set(['red', 'blk']));
    expect(pickVariant(ratchet, false, () => 0.99)).toBe('blu');
    expect(pickVariant(plain)).toBeNull();
  });

  describe('imageKeyFor', () => {
    const has = (keys: string[]) => (k: string) => keys.includes(k);

    it('uses the part photo for parts without variants', () => {
      expect(imageKeyFor(plain, null, has([]))).toBe('ratchet:4-60');
    });
    it('uses the chosen variant', () => {
      expect(imageKeyFor(ratchet, 'blk', has([]))).toBe(variantKey('ratchet:3-60', 'blk'));
    });
    it('without a valid choice: first variant with a photo', () => {
      const key = variantKey('ratchet:3-60', 'blu');
      expect(imageKeyFor(ratchet, null, has([key]))).toBe(key);
      expect(imageKeyFor(ratchet, 'deleted', has([key]))).toBe(key);
    });
    it('falls back to the old part photo, then to the first variant', () => {
      expect(imageKeyFor(ratchet, null, has(['ratchet:3-60']))).toBe('ratchet:3-60');
      expect(imageKeyFor(ratchet, null, has([]))).toBe(variantKey('ratchet:3-60', 'red'));
    });
  });
});
