import {
  chooseInSheet, collectionTab, craftAndSave, expect, navTo, openApp, ownParts, partRow, picture, readRecord,
  setCountdown, storedImage, test, timeRun,
} from './support';
import type { Page } from '@playwright/test';

const OLD_BACKUP = 'e2e/fixtures/backup-v2.json';

async function importBackup(page: Page, file: string) {
  await navTo(page, 'Mehr');
  await page.locator('input[type=file]').setInputFiles(file);
}

async function resetAll(page: Page) {
  await navTo(page, 'Mehr');
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Alle Daten löschen' }).click()]);
  await page.locator('nav').waitFor();
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
});

test('Alte Sicherung (Format 2, ohne Arenen) wird der ersten Arena zugeordnet', async ({ page }) => {
  await importBackup(page, OLD_BACKUP);
  await expect(page.getByText('Sicherung wiederhergestellt.')).toBeVisible();

  await navTo(page, 'Sammlung');
  await collectionTab(page, 'Arenen');
  await expect(page.locator('.row-button')).toHaveCount(1);
  await expect(page.locator('.row-button')).toContainText('Xtreme Battle Set Beystadium Arena');
  await expect(page.locator('.row-button')).toContainText('2 Zeiten · 1 Turnier');

  await navTo(page, 'Timer');
  await chooseInSheet(page, page.locator('.combo-button'), 'Ohne Bey');
  await page.getByRole('button', { name: 'Verlauf' }).click();
  await expect(page.locator('.run')).toHaveCount(2);

  await navTo(page, 'Mehr');
  await page.locator('.stat-tabs button').filter({ hasText: 'Turniere' }).click();
  await expect(page.locator('tbody tr')).toHaveText([/Dran Sword 3-60F\s*1\s*1\s*1/]);
});

test('Sicherung mit Fotos, Ausführungen und Arenen: exportieren, löschen, wiederherstellen', async ({ page }, testInfo) => {
  await ownParts(page, { blade: ['Dran Sword'], ratchet: ['3-60'], bit: ['Flat'] });
  await collectionTab(page, 'Blade');
  await partRow(page, 'Dran Sword').locator('button.thumb').click();
  await page.locator('dialog[open] input[type=file]:not([capture])').first().setInputFiles(await picture(page, 'disc', '#d62828'));
  await page.locator('dialog[open] .detail img').waitFor();
  await page.keyboard.press('Escape');

  await collectionTab(page, 'Ratsche');
  await partRow(page, '3-60').locator('button.thumb').click();
  await page.getByRole('textbox', { name: 'Neue Ausführung' }).fill('rot');
  await page.getByRole('button', { name: '➕ Ausführung' }).click();
  await page.locator('dialog[open] .variant-list input[type=file]:not([capture])').setInputFiles(await picture(page, 'disc', '#222222'));
  await expect(page.locator('dialog[open] .variant-list img')).toHaveCount(1);
  await page.keyboard.press('Escape');

  await collectionTab(page, 'Arenen');
  await page.getByRole('textbox', { name: 'Name der Arena' }).fill('Zweite Arena');
  await page.getByRole('button', { name: '➕ Hinzufügen' }).click();

  await craftAndSave(page, 'Dran Sword', '3-60', 'Flat');
  await setCountdown(page, 'Stumm');
  await navTo(page, 'Timer');
  await chooseInSheet(page, page.locator('.arena-button'), 'Zweite Arena');
  await timeRun(page, 700, 'Anna');

  const variantId = (await readRecord<{ variants: { id: string }[] }>(page, 'parts', 'ratchet:3-60'))!.variants[0].id;
  const file = testInfo.outputPath('beycraft-backup.json');
  await navTo(page, 'Mehr');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '⬇️ Sicherung exportieren' }).click(),
  ]);
  await download.saveAs(file);

  await resetAll(page);
  await navTo(page, 'Craft');
  await expect(page.locator('button.combo')).toHaveCount(0);
  expect(await storedImage(page, 'blade:dran-sword')).toBeNull();

  await importBackup(page, file);
  await expect(page.getByText('Sicherung wiederhergestellt.')).toBeVisible();
  await navTo(page, 'Craft');
  await expect(page.locator('button.combo .title')).toHaveText(['Dran Sword 3-60F']);
  expect(await storedImage(page, 'blade:dran-sword')).toBe('318x318 image/webp');
  expect(await storedImage(page, `ratchet:3-60#${variantId}`)).toBe('318x318 image/webp');
  await navTo(page, 'Sammlung');
  await collectionTab(page, 'Ratsche');
  await expect(partRow(page, '3-60')).toContainText('1 Ausführungen');
  await collectionTab(page, 'Arenen');
  await expect(page.locator('.row-button')).toHaveCount(2);
  await expect(page.locator('.row-button').filter({ hasText: 'Zweite Arena' })).toContainText('1 Zeit');
});

test('Ungültige Datei wird abgelehnt, Daten bleiben erhalten', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword'] });
  await importBackup(page, 'package.json');
  await expect(page.getByText('Import fehlgeschlagen: Keine gültige Beycraft-Sicherung.')).toBeVisible();
  await navTo(page, 'Sammlung');
  await collectionTab(page, 'Blade');
  await expect(partRow(page, 'Dran Sword').locator('input[type=checkbox]')).toBeChecked();
});
