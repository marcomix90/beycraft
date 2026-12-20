import { chooseInSheet, collectionTab, expect, navTo, partRow, readRecord, test } from './support';

/**
 * Update from the version before arenas: a database with schema version 2 (Dexie
 * version 2 = IndexedDB version 20) is created directly, then the current app opens it.
 */
test('Update einer Datenbank ohne Arenen: Zeiten und Turniere landen in der ersten Arena', async ({ page }) => {
  // An empty page on the same origin: the app (and its database code) is not loaded yet.
  await page.route('**/beycraft/seed', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,"><title>seed</title>' }),
  );
  await page.goto('seed');
  await page.evaluate(async () => {
    const photo = await new Promise<Blob>((resolve) => {
      const c = document.createElement('canvas');
      c.width = c.height = 40;
      c.getContext('2d')!.fillRect(0, 0, 40, 40);
      c.toBlob((b) => resolve(b!), 'image/png');
    });
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('beycraft', 20);
      open.onupgradeneeded = () => {
        const db = open.result;
        // Schema of version 2 (see db.ts): stores and indexes as Dexie created them.
        const parts = db.createObjectStore('parts', { keyPath: 'id' });
        parts.createIndex('type', 'type');
        parts.createIndex('owned', 'owned');
        db.createObjectStore('combos', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
        const runs = db.createObjectStore('runs', { keyPath: 'id' });
        runs.createIndex('comboId', 'comboId');
        runs.createIndex('createdAt', 'createdAt');
        db.createObjectStore('tournaments', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
        db.createObjectStore('partImages', { keyPath: 'partId' });

        const tx = open.transaction!;
        tx.objectStore('parts').put({ id: 'blade:dran-sword', type: 'blade', name: 'Dran Sword', owned: 1 });
        tx.objectStore('partImages').put({ partId: 'blade:dran-sword', blob: photo, updatedAt: 1 });
        tx.objectStore('combos').put({
          id: 'c1', bladeId: 'blade:dran-sword', ratchetId: 'ratchet:3-60', bitId: 'bit:flat', favorite: false, createdAt: 1,
        });
        tx.objectStore('runs').put({ id: 'r1', ms: 41000, comboId: 'c1', player: 'Anna', createdAt: 2 });
        tx.objectStore('runs').put({ id: 'r2', ms: 39000, player: 'Ben', createdAt: 3 });
        tx.objectStore('tournaments').put({
          id: 't1', name: 'Altes Turnier', winsNeeded: 1, championId: null, createdAt: 4,
          players: [{ id: 'p1', name: 'Anna' }, { id: 'p2', name: 'Ben' }, { id: 'p3', name: 'Cem' }],
          rounds: [
            [
              { a: 'p1', b: 'p2', winsA: 0, winsB: 0, winner: null },
              { a: 'p3', b: null, winsA: 0, winsB: 0, winner: 'p3' },
            ],
            [{ a: null, b: 'p3', winsA: 0, winsB: 0, winner: null }],
          ],
        });
      };
      open.onsuccess = () => {
        open.result.close();
        resolve();
      };
      open.onerror = () => reject(open.error);
    });
  });

  await page.goto('');
  await page.locator('nav').waitFor();

  // Data is still there and assigned to the automatically created arena.
  await navTo(page, 'Sammlung');
  await expect(partRow(page, 'Dran Sword').locator('img')).toHaveCount(1);
  await collectionTab(page, 'Arenen');
  await expect(page.locator('.row-button')).toHaveText([/Xtreme Battle Set Beystadium Arena\s*2 Zeiten · 1 Turnier/]);

  const run = await readRecord<{ arenaId: string }>(page, 'runs', 'r1');
  expect(run?.arenaId).toMatch(/^arena:/);
  const tournament = await readRecord<{ arenaMode: string; arenaId: string; rounds: { arenaId?: string }[][] }>(
    page, 'tournaments', 't1',
  );
  expect(tournament).toMatchObject({ arenaMode: 'fixed', arenaId: run!.arenaId });
  expect(tournament!.rounds[0][0].arenaId).toBe(run!.arenaId);
  expect(tournament!.rounds[0][1].arenaId).toBeUndefined(); // bye
  expect(tournament!.rounds[1][0].arenaId).toBe(run!.arenaId);

  await navTo(page, 'Timer');
  await chooseInSheet(page, page.locator('.combo-button'), 'Ohne Bey');
  await page.getByRole('button', { name: 'Verlauf' }).click();
  await expect(page.locator('.run')).toHaveCount(2);

  await navTo(page, 'Turnier');
  await page.locator('a[href="#/tournament/t1"]').click();
  await expect(page.locator('.arena-chip')).toContainText(['Xtreme Battle Set Beystadium Arena']);
});
