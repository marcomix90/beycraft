import { shuffle } from './combo';
import type { Match, Player, Tournament } from './types';

const emptyMatch = (): Match => ({ a: null, b: null, winsA: 0, winsB: 0, winner: null });

export function nextPowerOfTwo(n: number): number {
  let size = 1;
  while (size < n) size *= 2;
  return size;
}

/**
 * Creates a random single-elimination bracket. If the number of players is not a
 * power of two, some players get a bye (Freilos) in round 1. A bye never meets a bye.
 */
export function createBracket(players: Player[], rand = Math.random): Match[][] {
  if (players.length < 2) throw new Error('Mindestens 2 Teilnehmer.');
  const size = nextPowerOfTwo(players.length);
  const byes = size - players.length;
  const ids = shuffle(players.map((p) => p.id), rand);

  const first: Match[] = [];
  let i = 0;
  for (let m = 0; m < size / 2; m++) {
    const match = emptyMatch();
    match.a = ids[i++];
    match.b = m < byes ? null : ids[i++];
    first.push(match);
  }
  // Mix bye matches into the bracket so they don't all sit at the top.
  const rounds: Match[][] = [shuffle(first, rand)];
  for (let n = size / 4; n >= 1; n /= 2) {
    rounds.push(Array.from({ length: n }, emptyMatch));
  }
  return propagate(rounds, Infinity);
}

/**
 * Recomputes the whole bracket from the scores in round 1 upward: fills in winners,
 * advances them, and resets later matches whose participants changed (e.g. after a
 * result was corrected).
 */
export function propagate(rounds: Match[][], winsNeeded: number): Match[][] {
  const next = rounds.map((r) => r.map((m) => ({ ...m })));
  for (let r = 0; r < next.length; r++) {
    for (let i = 0; i < next[r].length; i++) {
      const m = next[r][i];
      if (r > 0) {
        const a = next[r - 1][i * 2].winner;
        const b = next[r - 1][i * 2 + 1].winner;
        if (a !== m.a || b !== m.b) {
          Object.assign(m, emptyMatch(), { a, b });
        }
      }
      m.winner = decideWinner(m, r === 0, winsNeeded);
    }
  }
  return next;
}

function decideWinner(m: Match, firstRound: boolean, winsNeeded: number): string | null {
  // Byes only exist in round 1 (every first-round match has at least one player).
  if (firstRound && m.a && !m.b) return m.a;
  if (m.a && m.b) {
    if (m.winsA >= winsNeeded) return m.a;
    if (m.winsB >= winsNeeded) return m.b;
  }
  return null;
}

/** Adds (+1) or removes (-1) a win for side a or b of a match. */
export function scoreMatch(
  t: Tournament,
  round: number,
  index: number,
  side: 'a' | 'b',
  delta: 1 | -1,
): Tournament {
  const rounds = t.rounds.map((r) => r.map((m) => ({ ...m })));
  const m = rounds[round][index];
  if (!m.a || !m.b) return t;
  const key = side === 'a' ? 'winsA' : 'winsB';
  const other = side === 'a' ? 'winsB' : 'winsA';
  if (delta === 1 && (m[key] >= t.winsNeeded || m[other] >= t.winsNeeded)) return t;
  m[key] = Math.max(0, m[key] + delta);
  const updated = propagate(rounds, t.winsNeeded);
  const championId = updated[updated.length - 1][0].winner;
  return {
    ...t,
    rounds: updated,
    championId,
    finishedAt: championId ? (t.finishedAt ?? Date.now()) : undefined,
  };
}

export function roundName(round: number, total: number): string {
  const fromEnd = total - 1 - round;
  if (fromEnd === 0) return 'Finale';
  if (fromEnd === 1) return 'Halbfinale';
  if (fromEnd === 2) return 'Viertelfinale';
  if (fromEnd === 3) return 'Achtelfinale';
  return `Runde ${round + 1}`;
}

/** Number of matches a player won in the tournament (bye advances excluded). */
export function matchWinsByPlayer(t: Tournament): Map<string, number> {
  const wins = new Map<string, number>();
  for (const round of t.rounds) {
    for (const m of round) {
      if (m.winner && m.a && m.b) wins.set(m.winner, (wins.get(m.winner) ?? 0) + 1);
    }
  }
  return wins;
}
