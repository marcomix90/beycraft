import { liveQuery } from 'dexie';
import { db } from './db';

// Live views on the database: components use them as Svelte stores ($parts etc.)
// and re-render whenever the data changes.

export const parts = liveQuery(() => db.parts.orderBy('id').toArray());
export const combos = liveQuery(() => db.combos.orderBy('createdAt').reverse().toArray());
export const runs = liveQuery(() => db.runs.orderBy('createdAt').reverse().toArray());
export const tournaments = liveQuery(() => db.tournaments.orderBy('createdAt').reverse().toArray());

/** Player names used so far (timetrial and tournaments), most recently used first. */
export const playerNames = liveQuery(async () => {
  const [allRuns, allTournaments] = await Promise.all([db.runs.toArray(), db.tournaments.toArray()]);
  const uses = [
    ...allRuns.filter((r) => r.player).map((r) => ({ name: r.player!, at: r.createdAt })),
    ...allTournaments.flatMap((t) => t.players.map((p) => ({ name: p.name, at: t.createdAt }))),
  ].filter((u) => !/^Spieler \d+$/.test(u.name)); // skip automatic placeholder names
  uses.sort((a, b) => b.at - a.at);
  return [...new Set(uses.map((u) => u.name))];
});
export const arenas = liveQuery(() => db.arenas.orderBy('createdAt').toArray());
