import {
  collectionTab, craftAndSave, expect, navTo, openApp, ownParts, partRow, pickPart, test, texts,
} from './support';

test.beforeEach(async ({ page }) => {
  await openApp(page);
});

test('Sammlung: Teile markieren, Anzahl ändern, eigenes Teil anlegen und löschen', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword', 'Hells Scythe'] });
  await expect(page.locator('.segmented button').first()).toContainText('2');

  await partRow(page, 'Dran Sword').getByRole('button', { name: 'mehr' }).click();
  await expect(partRow(page, 'Dran Sword').locator('.stepper')).toContainText('2×');

  await collectionTab(page, 'Ratsche');
  await page.getByRole('textbox', { name: 'Name' }).fill('1-50');
  await page.getByRole('button', { name: '➕ Hinzufügen' }).click();
  await expect(partRow(page, '1-50')).toContainText('eigenes');
  await partRow(page, '1-50').getByTitle('Löschen').click();
  await expect(partRow(page, '1-50')).toHaveCount(0);
});

test('Beycrafting: Bilderauswahl, Speichern mit Namen, Favorit und Laden', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword', 'Hells Scythe'], ratchet: ['3-60', '4-60'], bit: ['Flat', 'Ball'] });
  await navTo(page, 'Craft');
  await pickPart(page, 'Blade', 'Dran Sword');
  await pickPart(page, 'Ratsche', '3-60');
  await pickPart(page, 'Bit', 'Flat');
  await expect(page.locator('.preview .name')).toHaveText('Dran Sword 3-60F');

  await page.getByPlaceholder('Name (optional)').fill('Drache');
  await page.getByRole('button', { name: '💾 Speichern' }).click();
  await expect(page.locator('.preview')).toContainText('Gespeichert als „Drache“');
  await expect(page.locator('button.combo .title')).toHaveText(['Drache']);

  await page.locator('button.star').click();
  await expect(page.locator('button.star')).toHaveText('★');

  await pickPart(page, 'Blade', 'Hells Scythe');
  await expect(page.locator('.preview .name')).toHaveText('Hells Scythe 3-60F');
  await page.locator('button.combo').click();
  await expect(page.locator('.preview .name')).toHaveText('Dran Sword 3-60F');
});

test('Zufall: nur eigene Teile, fixierte Slots bleiben', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword', 'Hells Scythe'], ratchet: ['3-60', '4-60'], bit: ['Flat', 'Ball'] });
  await navTo(page, 'Craft');
  await pickPart(page, 'Blade', 'Hells Scythe');
  await page.getByRole('button', { name: 'Blade fixieren' }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole('button', { name: '🎲 Zufälliger Bey' }).click();
    const [blade, ratchet, bit] = await texts(page.locator('.slot-name'));
    expect(blade).toBe('Hells Scythe');
    expect(['3-60', '4-60']).toContain(ratchet);
    expect(['Flat', 'Ball']).toContain(bit);
  }
});

test('3er-Deck: jedes Teil höchstens einmal, alle speichern', async ({ page }) => {
  await ownParts(page, {
    blade: ['Dran Sword', 'Hells Scythe', 'Wizard Arrow'],
    ratchet: ['3-60', '4-60', '5-60'],
    bit: ['Flat', 'Ball', 'Taper'],
  });
  await navTo(page, 'Craft');
  await page.getByRole('button', { name: '🎲 Deck' }).click();
  const deck = await texts(page.locator('.list li .grow'));
  expect(deck).toHaveLength(3);
  for (const blade of ['Dran Sword', 'Hells Scythe', 'Wizard Arrow']) {
    expect(deck.filter((name) => name.startsWith(blade))).toHaveLength(1);
  }
  await page.getByRole('button', { name: '💾 Alle speichern' }).click();
  await expect(page.locator('button.combo')).toHaveCount(3);
});

test('Gespeicherter oder geladener Bey ist im Timetrial vorausgewählt', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword', 'Hells Scythe'], ratchet: ['3-60', '4-60'], bit: ['Flat', 'Ball'] });
  await craftAndSave(page, 'Dran Sword', '3-60', 'Flat');
  await navTo(page, 'Timer');
  await expect(page.locator('.combo-button')).toHaveAttribute('aria-label', 'Bey: Dran Sword 3-60F');

  await craftAndSave(page, 'Hells Scythe', '4-60', 'Ball');
  await navTo(page, 'Timer');
  await expect(page.locator('.combo-button')).toHaveAttribute('aria-label', 'Bey: Hells Scythe 4-60B');

  // A choice made in the timetrial survives a plain visit to Craft …
  await page.locator('.combo-button').click();
  await page.locator('dialog[open] .option').filter({ hasText: 'Dran Sword' }).click();
  await navTo(page, 'Craft');
  await navTo(page, 'Timer');
  await expect(page.locator('.combo-button')).toHaveAttribute('aria-label', 'Bey: Dran Sword 3-60F');

  // … but loading a saved bey in Craft hands it over.
  await navTo(page, 'Craft');
  await page.locator('button.combo').filter({ hasText: 'Hells Scythe' }).click();
  await navTo(page, 'Timer');
  await expect(page.locator('.combo-button')).toHaveAttribute('aria-label', 'Bey: Hells Scythe 4-60B');
});
