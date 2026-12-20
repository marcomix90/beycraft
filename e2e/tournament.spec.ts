import { collectionTab, expect, navTo, openApp, test, texts } from './support';
import type { Page } from '@playwright/test';

async function newTournament(page: Page, options: { players: string[]; wins: number; arena?: string }) {
  await navTo(page, 'Turnier');
  await page.getByRole('button', { name: '➕ Neues Turnier' }).click();
  await page.locator('.segmented button').filter({ hasText: new RegExp(`^${options.wins}$`) }).click();
  if (options.arena) await page.locator('.arena-option').filter({ hasText: options.arena }).click();
  await page.locator('input[type=number]').fill(String(options.players.length));
  for (const [i, name] of options.players.entries()) {
    await page.locator('.players li').nth(i).locator('.name-input input').fill(name);
  }
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '🎲 Turnierbaum auslosen' }).click();
  await page.locator('.round-tabs').waitFor();
}

async function addSecondArena(page: Page) {
  await navTo(page, 'Sammlung');
  await collectionTab(page, 'Arenen');
  await page.getByRole('textbox', { name: 'Name der Arena' }).fill('Zweite Arena');
  await page.getByRole('button', { name: '➕ Hinzufügen' }).click();
  await expect(page.locator('.row-button')).toHaveCount(2);
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
});

test('KO-Turnier mit Freilosen bis zum Sieger, Korrektur setzt spätere Runden zurück', async ({ page }) => {
  await newTournament(page, { players: ['Anna', 'Ben', 'Cem', 'Dana', 'Eli'], wins: 2 });
  await expect(page.locator('.round-tabs button')).toHaveText(['Viertelfinale', 'Halbfinale', 'Finale']);
  await expect(page.locator('.match.bye')).toHaveCount(3);

  // Always let the upper player win until there is a champion. Saving and showing a
  // result takes a moment (slow CI machines): never wait long for a button that may
  // just have been disabled by the last click.
  for (let i = 0; i < 80 && !(await page.locator('.champion').count()); i++) {
    const plus = page.locator('button.plus:not([disabled])').first();
    if (await plus.count()) await plus.click({ timeout: 1000 }).catch(() => {});
    await page.waitForTimeout(150);
  }
  await expect(page.locator('.champion')).toBeVisible();
  const champion = await page.locator('.champion .name').innerText();

  // Correct the final: the champion is gone again.
  await page.locator('.round-tabs').getByRole('button', { name: 'Finale', exact: true }).click();
  await page.locator('.match button[aria-label="Sieg abziehen"]:not([disabled])').first().click();
  await expect(page.locator('.champion')).toHaveCount(0);

  await page.getByRole('button', { name: 'Turnierbaum' }).click();
  await expect(page.locator('.tree .col')).toHaveCount(3);
  await navTo(page, 'Turnier');
  await expect(page.locator('a[href^="#/tournament/"]')).toHaveCount(1);
  expect(champion.length).toBeGreaterThan(0);
});

test('Arena zufällig je Match: pro Runde gleichmäßig verteilt, änderbar', async ({ page }) => {
  await addSecondArena(page);
  await newTournament(page, { players: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], wins: 1 });
  await expect(page.locator('p.muted.small').first()).toContainText('Arena: zufällig je Match');

  const arenas = await texts(page.locator('.arena-chip .grow'));
  expect(arenas).toHaveLength(4);
  expect(arenas.filter((a) => a === 'Zweite Arena')).toHaveLength(2);

  const first = arenas[0];
  await page.locator('.arena-chip').first().click();
  await page.locator('dialog[open] .arena-option').filter({ hasText: 'Andere Arena auslosen' }).click();
  await expect(page.locator('.arena-chip .grow').first()).not.toHaveText(first);

  await page.getByRole('button', { name: 'Turnierbaum' }).click();
  await expect(page.locator('.tree .tarena')).toHaveCount(7); // 4 + 2 + 1 matches
});

test('Feste Arena: alle Matches in der gewählten Arena', async ({ page }) => {
  await addSecondArena(page);
  await newTournament(page, { players: ['A', 'B', 'C', 'D', 'E'], wins: 1, arena: 'Fest: Zweite Arena' });
  await expect(page.locator('p.muted.small').first()).toContainText('Arena: Zweite Arena');
  expect(new Set(await texts(page.locator('.arena-chip .grow')))).toEqual(new Set(['Zweite Arena']));
});

test('Countdown-Leiste spielt eine Aufnahme ab, stoppt beim zweiten Tipp, verschwindet nach Turnierende', async ({ page }) => {
  await newTournament(page, { players: ['Anna', 'Ben'], wins: 1 });
  const bar = page.getByRole('button', { name: /Countdown/ });
  await expect(bar).toHaveAccessibleName('Countdown abspielen');
  await bar.click();
  await expect(bar).toHaveAccessibleName('Countdown stoppen');
  await expect(bar).toHaveAccessibleName('Countdown abspielen', { timeout: 10_000 }); // a recording lasts 4–6 s
  await bar.click();
  await expect(bar).toHaveAccessibleName('Countdown stoppen');
  await bar.click();
  await expect(bar).toHaveAccessibleName('Countdown abspielen');

  // Only needed while matches are played: gone once there is a champion.
  await page.locator('button.plus:not([disabled])').first().click();
  await expect(page.locator('.champion')).toBeVisible();
  await expect(bar).toHaveCount(0);
});
