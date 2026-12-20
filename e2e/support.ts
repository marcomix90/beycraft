import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Every test fails if the app logs an error or throws. Confirm dialogs are accepted
 * (the app asks before deleting things).
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (d) => void d.accept());
      await use(errors);
      expect(errors, 'Fehler in der Browser-Konsole').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

type PartType = 'blade' | 'ratchet' | 'bit';
const TAB: Record<PartType, string> = { blade: 'Blade', ratchet: 'Ratsche', bit: 'Bit' };

export async function openApp(page: Page, route = '') {
  await page.goto(route ? `#/${route}` : '');
  await page.locator('nav').waitFor();
}

/** Taps an icon of the bottom navigation (found by its accessible label). */
export const navTo = (page: Page, label: 'Craft' | 'Sammlung' | 'Timer' | 'Turnier' | 'Mehr') =>
  page.getByRole('navigation', { name: 'Hauptmenü' }).getByRole('link', { name: label, exact: true }).click();

/** Opens a tab in the collection (Blade, Ratsche, Bit, Arenen). */
export const collectionTab = (page: Page, label: string) =>
  page.locator('.segmented button').filter({ hasText: new RegExp(`^\\s*${label}`) }).click();

/** The list row of a part in the collection. */
export const partRow = (page: Page, name: string) =>
  page.locator('li').filter({ has: page.locator(`button[aria-label="${name}: Foto und Wiki"]`) });

/** Marks parts as owned in the collection. */
export async function ownParts(page: Page, parts: Partial<Record<PartType, string[]>>) {
  await navTo(page, 'Sammlung');
  for (const type of ['blade', 'ratchet', 'bit'] as const) {
    if (!parts[type]?.length) continue;
    await collectionTab(page, TAB[type]);
    for (const name of parts[type]!) await partRow(page, name).locator('input[type=checkbox]').check();
  }
}

/** Chooses the countdown variant in the settings (e.g. "Stumm" for fast tests). */
export async function setCountdown(page: Page, label: string) {
  await navTo(page, 'Mehr');
  await page.getByLabel(label, { exact: true }).check();
}

/** Picks a part in the Beycrafting picker sheet. */
export async function pickPart(page: Page, slot: 'Blade' | 'Ratsche' | 'Bit', tileText: string) {
  await page.locator(`button[aria-label^="${slot} wählen"]`).click();
  await page.locator('dialog[open] .tile').filter({ hasText: tileText }).first().click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
}

/** Builds a combo in Beycrafting and saves it. */
export async function craftAndSave(page: Page, blade: string, ratchet: string, bit: string) {
  await navTo(page, 'Craft');
  await pickPart(page, 'Blade', blade);
  await pickPart(page, 'Ratsche', ratchet);
  await pickPart(page, 'Bit', bit);
  await page.getByRole('button', { name: '💾 Speichern' }).click();
  await expect(page.getByText('Gespeichert!')).toBeVisible();
}

/** Chooses an option in a picture sheet opened by `button` (bey or arena selection). */
export async function chooseInSheet(page: Page, button: Locator, optionText: string) {
  await button.click();
  await page.locator('dialog[open] .option').filter({ hasText: optionText }).last().click();
}

/** Taps the big timetrial button (reacts on pointerdown like a finger). */
export const pressLaunch = (page: Page) =>
  page.locator('.launch').dispatchEvent('pointerdown', { button: 0, bubbles: true });

/** One complete timetrial run: countdown, spin for `ms`, stop. */
export async function timeRun(page: Page, ms: number, player?: string) {
  if (player !== undefined) {
    await page.locator('.name-input input').fill(player);
    await page.keyboard.press('Escape');
  }
  await pressLaunch(page);
  await page.locator('.launch.running').waitFor({ timeout: 15_000 });
  await page.waitForTimeout(ms);
  await pressLaunch(page);
  await page.locator('.launch.done').waitFor();
}

/** Text of all elements, whitespace collapsed. */
export async function texts(locator: Locator) {
  return (await locator.allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
}

/** A test picture drawn in the browser, ready for setInputFiles. */
export async function picture(page: Page, kind: 'bit-flat' | 'bit-point' | 'disc', color: string) {
  const dataUrl = await page.evaluate(
    ([kind, color]) => {
      const c = document.createElement('canvas');
      const g = c.getContext('2d')!;
      if (kind === 'disc') {
        // Square photo with white background
        c.width = c.height = 600;
        g.fillStyle = '#fff';
        g.fillRect(0, 0, 600, 600);
        g.fillStyle = color;
        g.beginPath();
        g.arc(300, 300, 150, 0, Math.PI * 2);
        g.fill();
      } else {
        // Tall wiki-style PNG: transparent background, wide margins, the tip at the bottom.
        c.width = 300;
        c.height = 900;
        g.fillStyle = color;
        g.fillRect(100, 150, 100, 520);
        g.beginPath();
        g.moveTo(100, 670);
        g.lineTo(200, 670);
        if (kind === 'bit-point') g.lineTo(150, 780);
        else {
          g.lineTo(190, 780);
          g.lineTo(110, 780);
        }
        g.fill();
      }
      return c.toDataURL('image/png');
    },
    [kind, color] as const,
  );
  return { name: `${kind}.png`, mimeType: 'image/png', buffer: Buffer.from(dataUrl.split(',')[1], 'base64') };
}

/** Reads a record straight from the app's IndexedDB (closes the connection again). */
export function readRecord<T>(page: Page, store: string, key: string): Promise<T | undefined> {
  return page.evaluate(
    ([store, key]) =>
      new Promise<T | undefined>((resolve, reject) => {
        const open = indexedDB.open('beycraft');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const req = db.transaction(store).objectStore(store).get(key);
          req.onsuccess = () => {
            db.close(); // an open connection would block deleting the database
            resolve(req.result as T | undefined);
          };
        };
      }),
    [store, key] as const,
  );
}

/** Size and type of a stored photo, e.g. "83x400 image/webp", or null. */
export function storedImage(page: Page, key: string): Promise<string | null> {
  return page.evaluate(
    (key) =>
      new Promise<string | null>((resolve) => {
        const open = indexedDB.open('beycraft');
        open.onsuccess = () => {
          const db = open.result;
          const req = db.transaction('partImages').objectStore('partImages').get(key);
          req.onsuccess = async () => {
            db.close();
            if (!req.result) return resolve(null);
            const bmp = await createImageBitmap(req.result.blob);
            resolve(`${bmp.width}x${bmp.height} ${req.result.blob.type}`);
          };
        };
      }),
    key,
  );
}
