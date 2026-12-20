import { describe, expect, it } from 'vitest';
import { activeArenas, withDefaultArena } from './arena';
import type { Arena, TimeRun, Tournament } from './types';

describe('activeArenas', () => {
  it('skips archived arenas and sorts by creation', () => {
    const arenas: Arena[] = [
      { id: 'arena:b', name: 'B', createdAt: 2 },
      { id: 'arena:x', name: 'X', createdAt: 0, archived: true },
      { id: 'arena:a', name: 'A', createdAt: 1 },
    ];
    expect(activeArenas(arenas).map((a) => a.id)).toEqual(['arena:a', 'arena:b']);
  });
});

describe('withDefaultArena', () => {
  // Data as stored before arenas existed: no arena fields at all.
  const oldRun = { id: 'r1', ms: 1000, createdAt: 0 } as TimeRun;
  const newRun: TimeRun = { id: 'r2', ms: 1000, createdAt: 0, arenaId: 'arena:2' };
  const oldTournament = {
    id: 't1', name: 'Alt', winsNeeded: 1, players: [], championId: null, createdAt: 0,
    rounds: [
      [
        { a: 'p1', b: 'p2', winsA: 0, winsB: 0, winner: null },
        { a: 'p3', b: null, winsA: 0, winsB: 0, winner: 'p3' },
      ],
      [{ a: null, b: 'p3', winsA: 0, winsB: 0, winner: null }],
    ],
  } as unknown as Tournament;

  it('assigns old times and tournaments to the default arena', () => {
    const { runs, tournaments } = withDefaultArena([oldRun, newRun], [oldTournament], 'arena:1');
    expect(runs).toEqual([{ ...oldRun, arenaId: 'arena:1' }]);
    expect(tournaments).toHaveLength(1);
    const t = tournaments[0];
    expect(t.arenaMode).toBe('fixed');
    expect(t.arenaId).toBe('arena:1');
    expect(t.rounds[0][0].arenaId).toBe('arena:1');
    expect(t.rounds[0][1].arenaId).toBeUndefined(); // bye
    expect(t.rounds[1][0].arenaId).toBe('arena:1');
  });

  it('leaves data that already has an arena alone', () => {
    const migrated = withDefaultArena([oldRun], [oldTournament], 'arena:1');
    const again = withDefaultArena(migrated.runs, migrated.tournaments, 'arena:9');
    expect(again.runs).toEqual([]);
    expect(again.tournaments).toEqual([]);
  });
});
