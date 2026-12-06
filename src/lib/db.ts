import Dexie, { type EntityTable } from 'dexie';
import { CATALOG } from './catalog';
import type { Combo, Part, TimeRun, Tournament } from './types';

export const db = new Dexie('beycraft') as Dexie & {
  parts: EntityTable<Part, 'id'>;
  combos: EntityTable<Combo, 'id'>;
  runs: EntityTable<TimeRun, 'id'>;
  tournaments: EntityTable<Tournament, 'id'>;
};

db.version(1).stores({
  parts: 'id, type, owned',
  combos: 'id, createdAt',
  runs: 'id, comboId, createdAt',
  tournaments: 'id, createdAt',
});

/** Adds catalog parts that are not in the database yet (new installs and catalog updates). */
export async function seedCatalog() {
  const existing = new Set(await db.parts.toCollection().primaryKeys());
  const missing = CATALOG.filter((c) => !existing.has(c.id)).map((c) => ({ ...c, owned: 0 }));
  if (missing.length) await db.parts.bulkAdd(missing);
}

export const newId = () => crypto.randomUUID();

// ---------- Backup ----------

const BACKUP_FORMAT = 'beycraft-backup';

export async function exportData() {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    parts: await db.parts.toArray(),
    combos: await db.combos.toArray(),
    runs: await db.runs.toArray(),
    tournaments: await db.tournaments.toArray(),
  };
}

/** Replaces all data with the backup's content. */
export async function importData(data: unknown) {
  const d = data as Awaited<ReturnType<typeof exportData>>;
  if (!d || d.format !== BACKUP_FORMAT || !Array.isArray(d.parts)) {
    throw new Error('Keine gültige Beycraft-Sicherung.');
  }
  await db.transaction('rw', [db.parts, db.combos, db.runs, db.tournaments], async () => {
    await Promise.all([db.parts.clear(), db.combos.clear(), db.runs.clear(), db.tournaments.clear()]);
    await db.parts.bulkAdd(d.parts);
    await db.combos.bulkAdd(d.combos ?? []);
    await db.runs.bulkAdd(d.runs ?? []);
    await db.tournaments.bulkAdd(d.tournaments ?? []);
  });
  await seedCatalog();
}

export async function resetAll() {
  await db.delete();
  await db.open();
  await seedCatalog();
}
