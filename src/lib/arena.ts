import type { Arena, TimeRun, Tournament } from './types';

/** Name of the arena that is created automatically (first start, older data). */
export const DEFAULT_ARENA_NAME = 'Xtreme Battle Set Beystadium Arena';

export const newArenaId = () => `arena:${crypto.randomUUID()}`;

/** Active arenas in creation order; the first one is the default. */
export function activeArenas(arenas: Arena[]): Arena[] {
  return [...arenas].filter((a) => !a.archived).sort((a, b) => a.createdAt - b.createdAt);
}

/**
 * Assigns data from before arenas existed (or from older backups) to `arenaId`:
 * times without arena, and tournaments without arena setting (played in that arena).
 * Returns only the records that changed.
 */
export function withDefaultArena(runs: TimeRun[], tournaments: Tournament[], arenaId: string) {
  const changedRuns = runs.filter((r) => !r.arenaId).map((r) => ({ ...r, arenaId }));
  const changedTournaments = tournaments
    .filter((t) => !t.arenaMode)
    .map((t) => ({
      ...t,
      arenaMode: 'fixed' as const,
      arenaId,
      rounds: t.rounds.map((round, r) =>
        round.map((m) => (r === 0 && !m.b ? m : { ...m, arenaId: m.arenaId ?? arenaId })),
      ),
    }));
  return { runs: changedRuns, tournaments: changedTournaments };
}
