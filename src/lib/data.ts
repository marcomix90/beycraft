import { liveQuery } from 'dexie';
import { db } from './db';

// Live views on the database: components use them as Svelte stores ($parts etc.)
// and re-render whenever the data changes.

export const parts = liveQuery(() => db.parts.orderBy('id').toArray());
export const combos = liveQuery(() => db.combos.orderBy('createdAt').reverse().toArray());
export const runs = liveQuery(() => db.runs.orderBy('createdAt').reverse().toArray());
export const tournaments = liveQuery(() => db.tournaments.orderBy('createdAt').reverse().toArray());
