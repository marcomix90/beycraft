import { describe, expect, it } from 'vitest';
import { timeStatsByCombo, tournamentStatsByCombo } from './stats';
import type { Combo, TimeRun, Tournament } from './types';

const combo = (id: string): Combo =>
  ({ id, bladeId: 'b', ratchetId: 'r', bitId: 't', favorite: false, createdAt: 0 });
const combos = [combo('c1'), combo('c2'), combo('c3')];

describe('tournamentStatsByCombo', () => {
  it('aggregates titles and match wins regardless of arena', () => {
    const t: Tournament = {
      id: 't1', name: 'T', winsNeeded: 1, arenaMode: 'random', createdAt: 0, championId: 'p1',
      players: [
        { id: 'p1', name: 'A', comboId: 'c1' },
        { id: 'p2', name: 'B', comboId: 'c2' },
        { id: 'p3', name: 'C', comboId: 'c2' },
      ],
      rounds: [
        [
          { a: 'p1', b: 'p2', winsA: 1, winsB: 0, winner: 'p1', arenaId: 'arena:1' },
          { a: 'p3', b: null, winsA: 0, winsB: 0, winner: 'p3' },
        ],
        [{ a: 'p1', b: 'p3', winsA: 1, winsB: 0, winner: 'p1', arenaId: 'arena:2' }],
      ],
    };
    const [first, second] = tournamentStatsByCombo(combos, [t]);
    expect(first).toEqual({ comboId: 'c1', titles: 1, matchWins: 2, tournaments: 1 });
    // c2 is used by two players but counted as one tournament.
    expect(second).toEqual({ comboId: 'c2', titles: 0, matchWins: 0, tournaments: 1 });
  });
});

describe('timeStatsByCombo', () => {
  const run = (id: string, ms: number, arenaId: string, comboId = 'c2'): TimeRun =>
    ({ id, ms, arenaId, comboId, createdAt: 0 });
  const runs = [
    run('r1', 30000, 'arena:1'),
    run('r2', 50000, 'arena:1'),
    run('r3', 90000, 'arena:2'),
    run('r4', 20000, 'arena:1', 'c1'),
  ];

  it('only counts times of the given arena', () => {
    expect(timeStatsByCombo(combos, runs, 'arena:1')).toEqual([
      { comboId: 'c2', runs: 2, bestMs: 50000, avgMs: 40000 },
      { comboId: 'c1', runs: 1, bestMs: 20000, avgMs: 20000 },
    ]);
    expect(timeStatsByCombo(combos, runs, 'arena:2')).toEqual([
      { comboId: 'c2', runs: 1, bestMs: 90000, avgMs: 90000 },
    ]);
  });
});
