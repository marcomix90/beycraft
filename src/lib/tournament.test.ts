import { describe, expect, it } from 'vitest';
import { createBracket, matchWinsByPlayer, nextPowerOfTwo, roundName, scoreMatch } from './tournament';
import type { Player, Tournament } from './types';

const players = (n: number): Player[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Spieler ${i}` }));

const tournament = (n: number, winsNeeded = 1): Tournament => {
  const ps = players(n);
  return {
    id: 't', name: 'Test', winsNeeded, players: ps, rounds: createBracket(ps),
    championId: null, createdAt: 0,
  };
};

/** Plays every open match, side a always wins. */
function playOut(t: Tournament): Tournament {
  for (let r = 0; r < t.rounds.length; r++) {
    for (let i = 0; i < t.rounds[r].length; i++) {
      while (t.rounds[r][i].a && t.rounds[r][i].b && !t.rounds[r][i].winner) {
        t = scoreMatch(t, r, i, 'a', 1);
      }
    }
  }
  return t;
}

describe('createBracket', () => {
  it('rounds up to the next power of two', () => {
    expect([1, 2, 3, 5, 8, 9].map(nextPowerOfTwo)).toEqual([1, 2, 4, 8, 8, 16]);
  });

  it.each([2, 3, 4, 5, 6, 7, 8, 11, 16])('places all %i players exactly once', (n) => {
    const rounds = createBracket(players(n));
    const size = nextPowerOfTwo(n);
    expect(rounds[0]).toHaveLength(size / 2);
    expect(rounds).toHaveLength(Math.log2(size));
    const placed = rounds[0].flatMap((m) => [m.a, m.b]).filter(Boolean);
    expect(new Set(placed).size).toBe(n);
    expect(rounds[0].every((m) => m.a !== null)).toBe(true); // never bye vs bye
  });

  it('advances bye players automatically', () => {
    const rounds = createBracket(players(5));
    const byeMatches = rounds[0].filter((m) => m.b === null);
    expect(byeMatches).toHaveLength(3);
    expect(byeMatches.every((m) => m.winner === m.a)).toBe(true);
  });

  it('rejects fewer than 2 players', () => {
    expect(() => createBracket(players(1))).toThrow();
  });
});

describe('scoreMatch', () => {
  it('declares a winner after the needed number of wins', () => {
    let t = tournament(2, 3);
    t = scoreMatch(t, 0, 0, 'a', 1);
    t = scoreMatch(t, 0, 0, 'a', 1);
    expect(t.rounds[0][0].winner).toBeNull();
    t = scoreMatch(t, 0, 0, 'a', 1);
    expect(t.rounds[0][0].winner).toBe(t.rounds[0][0].a);
    expect(t.championId).toBe(t.rounds[0][0].a);
    // No more wins once decided.
    expect(scoreMatch(t, 0, 0, 'b', 1)).toBe(t);
  });

  it.each([3, 5, 6, 8])('finds a champion with %i players', (n) => {
    const t = playOut(tournament(n, 2));
    expect(t.championId).not.toBeNull();
    expect(t.finishedAt).toBeDefined();
  });

  it('resets later matches when a result is corrected', () => {
    let t = tournament(4, 1);
    t = scoreMatch(t, 0, 0, 'a', 1);
    t = scoreMatch(t, 0, 1, 'a', 1);
    t = scoreMatch(t, 1, 0, 'a', 1);
    expect(t.championId).not.toBeNull();
    // Correct the first match: b wins instead.
    t = scoreMatch(t, 0, 0, 'a', -1);
    expect(t.rounds[1][0].a).toBeNull();
    expect(t.championId).toBeNull();
    expect(t.finishedAt).toBeUndefined();
    t = scoreMatch(t, 0, 0, 'b', 1);
    expect(t.rounds[1][0].a).toBe(t.rounds[0][0].b);
    expect(t.rounds[1][0].winsA).toBe(0);
  });

  it('counts match wins without byes', () => {
    const t = playOut(tournament(3, 1));
    const wins = matchWinsByPlayer(t);
    expect([...wins.values()].reduce((a, b) => a + b, 0)).toBe(2);
  });
});

describe('roundName', () => {
  it('names the last rounds', () => {
    expect([0, 1, 2, 3].map((r) => roundName(r, 4))).toEqual([
      'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale',
    ]);
    expect(roundName(0, 5)).toBe('Runde 1');
  });
});
