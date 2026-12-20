import { matchWinsByPlayer } from './tournament';
import type { Combo, TimeRun, Tournament } from './types';

export interface TournamentStats {
  comboId: string;
  titles: number;
  matchWins: number;
  tournaments: number;
}

export interface TimeStats {
  comboId: string;
  runs: number;
  bestMs: number;
  avgMs: number;
}

/** Tournament success per saved combo, regardless of the arena. */
export function tournamentStatsByCombo(combos: Combo[], tournaments: Tournament[]): TournamentStats[] {
  const stats = new Map<string, TournamentStats>(
    combos.map((c) => [c.id, { comboId: c.id, titles: 0, matchWins: 0, tournaments: 0 }]),
  );
  for (const t of tournaments) {
    const wins = matchWinsByPlayer(t);
    const counted = new Set<string>();
    for (const p of t.players) {
      const s = p.comboId ? stats.get(p.comboId) : undefined;
      if (!s) continue;
      // Several players may use the same combo: count the tournament once.
      if (!counted.has(s.comboId)) s.tournaments++;
      counted.add(s.comboId);
      s.matchWins += wins.get(p.id) ?? 0;
      if (t.championId === p.id) s.titles++;
    }
  }
  return [...stats.values()]
    .filter((s) => s.tournaments)
    .sort((a, b) => b.titles - a.titles || b.matchWins - a.matchWins);
}

/** Timetrial results per saved combo in one arena (times of different arenas are not comparable). */
export function timeStatsByCombo(combos: Combo[], runs: TimeRun[], arenaId: string): TimeStats[] {
  const stats = new Map<string, TimeStats>(combos.map((c) => [c.id, { comboId: c.id, runs: 0, bestMs: 0, avgMs: 0 }]));
  const totals = new Map<string, number>();
  for (const r of runs) {
    const s = r.arenaId === arenaId && r.comboId ? stats.get(r.comboId) : undefined;
    if (!s) continue;
    s.runs++;
    s.bestMs = Math.max(s.bestMs, r.ms);
    totals.set(s.comboId, (totals.get(s.comboId) ?? 0) + r.ms);
  }
  for (const s of stats.values()) {
    if (s.runs) s.avgMs = (totals.get(s.comboId) ?? 0) / s.runs;
  }
  return [...stats.values()].filter((s) => s.runs).sort((a, b) => b.bestMs - a.bestMs);
}
