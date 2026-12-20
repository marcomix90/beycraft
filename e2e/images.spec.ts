import {
  collectionTab, craftAndSave, expect, navTo, openApp, ownParts, partRow, pickPart, picture, readRecord,
  storedImage, test, texts,
} from './support';
import type { Page } from '@playwright/test';

const galleryInput = (page: Page) => page.locator('dialog[open] input[type=file]:not([capture])').first();

async function openPart(page: Page, name: string) {
  await partRow(page, name).locator('button.thumb').click();
  await page.locator('dialog[open]').waitFor();
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
});

test('Hohes Bit-Bild bleibt vollständig erhalten, leere Ränder werden entfernt', async ({ page }) => {
  await ownParts(page, { bit: ['Rush', 'Cyclone'] });
  await openPart(page, 'Rush');
  await galleryInput(page).setInputFiles(await picture(page, 'bit-flat', '#1d6fd1'));
  await page.locator('dialog[open] .detail img').waitFor();
  // Input 300 x 900 with the part (100 x 630) in the middle: kept in full incl. the tip,
  // margins trimmed (3 % padding), longest side 400 px.
  expect(await storedImage(page, 'bit:rush')).toBe('83x400 image/webp');
  await page.keyboard.press('Escape');

  await openPart(page, 'Cyclone');
  await galleryInput(page).setInputFiles(await picture(page, 'bit-point', '#1d6fd1'));
  await page.locator('dialog[open] .detail img').waitFor();
  await page.keyboard.press('Escape');

  // Similar bits can be told apart by the abbreviation badge.
  await navTo(page, 'Craft');
  await page.locator('button[aria-label^="Bit wählen"]').click();
  await expect(page.locator('dialog[open] .tile .badge-abbr')).toHaveText(['C', 'R']);
});

test('Foto auf weißem Grund wird auf den Inhalt zugeschnitten', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword'] });
  await openPart(page, 'Dran Sword');
  await galleryInput(page).setInputFiles(await picture(page, 'disc', '#d62828'));
  await page.locator('dialog[open] .detail img').waitFor();
  // 600 x 600 photo, disc of 300 px: trimmed to 300 px plus 3 % padding.
  expect(await storedImage(page, 'blade:dran-sword')).toBe('318x318 image/webp');
  await page.getByRole('button', { name: 'Foto löschen' }).click();
  await expect(page.locator('dialog[open] .detail img')).toHaveCount(0);
});

test('Ratschen-Ausführungen: Sammlung, Crafting, Zufall und Namen ohne Farbe', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword'], ratchet: ['3-60', '4-60'], bit: ['Rush'] });
  await collectionTab(page, 'Ratsche');
  await openPart(page, '3-60');
  await galleryInput(page).setInputFiles(await picture(page, 'disc', '#d62828'));
  await page.locator('dialog[open] .detail img').waitFor();

  const variantRows = page.locator('dialog[open] .variant-list li');
  const row = (label: string) =>
    variantRows.filter({ has: page.locator(`button[aria-label="Ausführung ${label} löschen"]`) });
  for (const label of ['rot', 'schwarz', 'blau']) {
    const before = await variantRows.count();
    await page.getByRole('textbox', { name: 'Neue Ausführung' }).fill(label);
    await page.getByRole('button', { name: '➕ Ausführung' }).click();
    await expect(variantRows).toHaveCount(before + 1);
  }
  // The existing photo now belongs to the first variant.
  expect(await storedImage(page, 'ratchet:3-60')).toBeNull();
  await expect(row('rot').locator('img')).toHaveCount(1);

  await row('schwarz').locator('input[type=file]:not([capture])').setInputFiles(await picture(page, 'disc', '#222222'));
  await expect(row('schwarz').locator('img')).toHaveCount(1);
  await row('schwarz').getByRole('button', { name: 'mehr' }).click();
  await row('blau').getByRole('button', { name: 'weniger' }).click();
  await expect(page.locator('dialog[open] .variant-list .stepper span')).toHaveText(['1×', '2×', '0×']);
  await page.keyboard.press('Escape');
  await expect(partRow(page, '3-60')).toContainText('3 Ausführungen');
  await expect(partRow(page, '3-60').locator('.variants-btn')).toContainText('3×');

  // Crafting: every owned variant is its own tile; "blau" (0×) is hidden.
  await navTo(page, 'Craft');
  await pickPart(page, 'Blade', 'Dran Sword');
  await pickPart(page, 'Bit', 'Rush');
  await page.locator('button[aria-label^="Ratsche wählen"]').click();
  expect(await texts(page.locator('dialog[open] .tile'))).toEqual(['3-60 rot', '3-60 schwarz', '⚙ 4-60 4-60']);
  await page.locator('dialog[open] .tile').filter({ hasText: 'schwarz' }).click();
  await expect(page.locator('.slot-variant')).toHaveText('schwarz');
  await expect(page.locator('.preview .name')).toHaveText('Dran Sword 3-60R');
  await page.getByRole('button', { name: '💾 Speichern' }).click();

  // Another colour is the same bey.
  await pickPart(page, 'Ratsche', 'rot');
  await expect(page.locator('.preview')).toContainText('Gespeichert');
  await expect(page.getByRole('button', { name: '💾 Speichern' })).toHaveCount(0);

  const seen = new Set<string>();
  for (let i = 0; i < 25; i++) {
    await page.getByRole('button', { name: '🎲 Zufälliger Bey' }).click();
    if ((await page.locator('.slot-name').nth(1).innerText()).startsWith('3-60')) {
      seen.add(await page.locator('.slot-variant').innerText());
    }
  }
  expect([...seen].every((label) => ['rot', 'schwarz'].includes(label))).toBe(true);

  // Elsewhere the bey is shown without colour.
  await navTo(page, 'Timer');
  await expect(page.locator('.combo-button')).toHaveAttribute('aria-label', 'Bey: Dran Sword 3-60R');
});

test('Letzte Ausführung entfernen macht die Ratsche wieder zu einem einfachen Teil', async ({ page }) => {
  await ownParts(page, { ratchet: ['3-60'] });
  await openPart(page, '3-60');
  await page.getByRole('textbox', { name: 'Neue Ausführung' }).fill('rot');
  await page.getByRole('button', { name: '➕ Ausführung' }).click();
  await page.locator('dialog[open] .variant-list input[type=file]:not([capture])').setInputFiles(await picture(page, 'disc', '#d62828'));
  await expect(page.locator('dialog[open] .variant-list img')).toHaveCount(1);

  await page.getByRole('button', { name: 'Ausführung rot löschen' }).click();
  await expect(page.locator('dialog[open] .variant-list')).toHaveCount(0);
  expect(await storedImage(page, 'ratchet:3-60')).toBe('318x318 image/webp');
  const part = await readRecord<{ owned: number; variants?: unknown }>(page, 'parts', 'ratchet:3-60');
  expect(part).toMatchObject({ owned: 1 });
  expect(part?.variants).toBeUndefined();
  await page.keyboard.press('Escape');
  await collectionTab(page, 'Ratsche');
  await expect(partRow(page, '3-60').locator('.stepper')).toContainText('1×');
});

test('Bey-Auswahl zeigt die Teilebilder', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword'], ratchet: ['3-60'], bit: ['Flat'] });
  await craftAndSave(page, 'Dran Sword', '3-60', 'Flat');
  await navTo(page, 'Timer');
  await page.locator('.combo-button').click();
  await expect(page.locator('dialog[open] .option').filter({ hasText: 'Dran Sword' }).locator('.thumbs .img')).toHaveCount(3);
});
