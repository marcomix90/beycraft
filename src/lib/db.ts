import Dexie, { type EntityTable } from 'dexie';
import { CATALOG } from './catalog';
import type { Combo, Part, PartImage, TimeRun, Tournament } from './types';

export const db = new Dexie('beycraft') as Dexie & {
  parts: EntityTable<Part, 'id'>;
  partImages: EntityTable<PartImage, 'partId'>;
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

db.version(2).stores({
  partImages: 'partId',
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

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const dataUrlToBlob = async (url: string) => (await fetch(url)).blob();

export async function exportData() {
  const images = await db.partImages.toArray();
  return {
    format: BACKUP_FORMAT,
    version: 2,
    exportedAt: new Date().toISOString(),
    parts: await db.parts.toArray(),
    partImages: await Promise.all(
      images.map(async (i) => ({ partId: i.partId, updatedAt: i.updatedAt, data: await blobToDataUrl(i.blob) })),
    ),
    combos: await db.combos.toArray(),
    runs: await db.runs.toArray(),
    tournaments: await db.tournaments.toArray(),
  };
}

/** Replaces all data with the backup's content. Accepts backups from version 1 (no images) on. */
export async function importData(data: unknown) {
  const d = data as Awaited<ReturnType<typeof exportData>>;
  if (!d || d.format !== BACKUP_FORMAT || !Array.isArray(d.parts)) {
    throw new Error('Keine gültige Beycraft-Sicherung.');
  }
  // Decode images before the transaction: IndexedDB transactions must not await other work.
  const images: PartImage[] = await Promise.all(
    (d.partImages ?? []).map(async (i) => ({ partId: i.partId, updatedAt: i.updatedAt, blob: await dataUrlToBlob(i.data) })),
  );
  const tables = [db.parts, db.partImages, db.combos, db.runs, db.tournaments];
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
    await db.parts.bulkAdd(d.parts);
    await db.partImages.bulkAdd(images);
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
