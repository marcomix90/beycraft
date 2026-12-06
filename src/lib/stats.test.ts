import { describe, expect, it } from 'vitest';
import { statsByCombo } from './stats';
import type { Combo, Tournament } from './types';

const combo = (id: string): Combo =>
  ({ id, bladeId: 'b', ratchetId: 'r', bitId: 't', favorite: false, createdAt: 0 });

describe('statsByCombo', () => {
  it('aggregates titles, match wins and times', () => {
    const t: Tournament = {
      id: 't1', name: 'T', winsNeeded: 1, createdAt: 0, championId: 'p1',
      players: [
        { id: 'p1', name: 'A', comboId: 'c1' },
        { id: 'p2', name: 'B', comboId: 'c2' },
        { id: 'p3', name: 'C', comboId: 'c2' },
      ],
      rounds: [
        [
          { a: 'p1', b: 'p2', winsA: 1, winsB: 0, winner: 'p1' },
          { a: 'p3', b: null, winsA: 0, winsB: 0, winner: 'p3' },
        ],
        [{ a: 'p1', b: 'p3', winsA: 1, winsB: 0, winner: 'p1' }],
      ],
    };
    const runs = [
      { id: 'r1', ms: 30000, comboId: 'c2', createdAt: 0 },
      { id: 'r2', ms: 50000, comboId: 'c2', createdAt: 0 },
    ];
    const [first, second] = statsByCombo([combo('c1'), combo('c2'), combo('c3')], runs, [t]);
    expect(first).toMatchObject({ comboId: 'c1', titles: 1, matchWins: 2, tournaments: 1, runs: 0 });
    expect(second).toMatchObject({ comboId: 'c2', titles: 0, matchWins: 0, tournaments: 1, runs: 2, bestMs: 50000, avgMs: 40000 });
  });
});
