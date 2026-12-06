import type { Combo, Part, PartType } from './types';

export const PART_TYPES: PartType[] = ['blade', 'ratchet', 'bit'];

export const PART_LABEL: Record<PartType, string> = {
  blade: 'Blade',
  ratchet: 'Ratsche',
  bit: 'Bit',
};

export type Selection = Record<PartType, string | null>;

const slotKey = { blade: 'bladeId', ratchet: 'ratchetId', bit: 'bitId' } as const;

export function selectionOf(combo: Combo): Selection {
  return { blade: combo.bladeId, ratchet: combo.ratchetId, bit: combo.bitId };
}

/** Standard notation, e.g. "Dran Sword 3-60F". */
export function partsName(sel: Selection, parts: Map<string, Part>): string {
  const blade = sel.blade ? parts.get(sel.blade) : undefined;
  const ratchet = sel.ratchet ? parts.get(sel.ratchet) : undefined;
  const bit = sel.bit ? parts.get(sel.bit) : undefined;
  const bitShort = bit ? (bit.abbr ?? ` ${bit.name}`) : '';
  return [blade?.name ?? '?', `${ratchet?.name ?? '?'}${bitShort}`].join(' ');
}

export function comboName(combo: Combo, parts: Map<string, Part>): string {
  return combo.name?.trim() || partsName(selectionOf(combo), parts);
}

export function sameParts(combo: Combo, sel: Selection): boolean {
  return PART_TYPES.every((t) => combo[slotKey[t]] === sel[t]);
}

export function pick<T>(items: T[], rand = Math.random): T | undefined {
  return items.length ? items[Math.floor(rand() * items.length)] : undefined;
}

/**
 * Picks a random part for every slot that is not locked.
 * Only parts in `pool` are considered.
 */
export function randomSelection(
  current: Selection,
  locked: Record<PartType, boolean>,
  pool: Part[],
  rand = Math.random,
): Selection {
  const next = { ...current };
  for (const t of PART_TYPES) {
    if (locked[t]) continue;
    next[t] = pick(pool.filter((p) => p.type === t), rand)?.id ?? null;
  }
  return next;
}

export function shuffle<T>(items: T[], rand = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Builds `size` combos in which every part appears at most once (deck rule of the
 * official 3on3 format). Returns null if there are not enough different parts.
 */
export function randomDeck(pool: Part[], size = 3, rand = Math.random): Selection[] | null {
  const lists = PART_TYPES.map((t) => shuffle(pool.filter((p) => p.type === t).map((p) => p.id), rand));
  if (lists.some((l) => l.length < size)) return null;
  return Array.from({ length: size }, (_, i) => ({
    blade: lists[0][i],
    ratchet: lists[1][i],
    bit: lists[2][i],
  }));
}
