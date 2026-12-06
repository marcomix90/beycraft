import { matchWinsByPlayer } from './tournament';
import type { Combo, TimeRun, Tournament } from './types';

export interface ComboStats {
  comboId: string;
  titles: number;
  matchWins: number;
  tournaments: number;
  runs: number;
  bestMs: number;
  avgMs: number;
}

/** Aggregates tournament results and timetrial runs per saved combo. */
export function statsByCombo(combos: Combo[], runs: TimeRun[], tournaments: Tournament[]): ComboStats[] {
  const stats = new Map<string, ComboStats>(
    combos.map((c) => [c.id, { comboId: c.id, titles: 0, matchWins: 0, tournaments: 0, runs: 0, bestMs: 0, avgMs: 0 }]),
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

  const totals = new Map<string, number>();
  for (const r of runs) {
    const s = r.comboId ? stats.get(r.comboId) : undefined;
    if (!s) continue;
    s.runs++;
    s.bestMs = Math.max(s.bestMs, r.ms);
    totals.set(s.comboId, (totals.get(s.comboId) ?? 0) + r.ms);
  }
  for (const s of stats.values()) {
    if (s.runs) s.avgMs = (totals.get(s.comboId) ?? 0) / s.runs;
  }

  return [...stats.values()]
    .filter((s) => s.tournaments || s.runs)
    .sort((a, b) => b.titles - a.titles || b.matchWins - a.matchWins || b.bestMs - a.bestMs);
}
