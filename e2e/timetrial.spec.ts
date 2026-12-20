import {
  chooseInSheet, collectionTab, craftAndSave, expect, navTo, openApp, ownParts, pressLaunch, setCountdown, test,
  texts, timeRun,
} from './support';
import type { Page } from '@playwright/test';

/**
 * Starts a countdown and records when each text appears on the button and when the
 * timer starts (performance.now() of the page, relative to the tap).
 */
async function measureCountdown(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { cues: { t: string; at: number }[] };
    w.cues = [];
    const el = document.querySelector('.launch')!;
    new MutationObserver(() => {
      const t = el.classList.contains('running') ? 'RIP' : el.querySelector('.count')?.textContent?.trim();
      const last = w.cues[w.cues.length - 1];
      if (t && t !== last?.t) w.cues.push({ t, at: performance.now() });
    }).observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  await pressLaunch(page);
  await page.locator('.launch.running').waitFor({ timeout: 15_000 });
  await page.waitForTimeout(1000);
  const stoppedAt = await page.evaluate(() => {
    const at = performance.now();
    document.querySelector('.launch')!.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    return at;
  });
  await page.locator('.launch.done').waitFor();
  const cues = await page.evaluate(() => (window as unknown as { cues: { t: string; at: number }[] }).cues);
  const at = (t: string) => cues.find((c) => c.t === t)!.at;
  const shownMs = Number((await page.locator('.launch .time').innerText()).replace(/s$/, '').replace(',', '.')) * 1000;
  return {
    texts: cues.map((c) => c.t),
    threeToRip: at('RIP') - at('3'),
    shownMinusMeasured: shownMs - (stoppedAt - at('RIP')),
  };
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
});

// Times measured in the waveforms of the recordings (countdown.ts): "3" to "Rip".
// The test sees when texts appear on screen, which jitters more on busy CI machines than
// the timer itself (its start is computed, not taken from the display).
const TOLERANCE_MS = process.env.CI ? 300 : 150;
for (const [voice, expected] of [['Stimme J', 3250], ['Stimme M', 5100], ['Pieptöne', 3600]] as const) {
  test(`Countdown „${voice}“: Texte im Takt, Timer startet bei Rip`, async ({ page }) => {
    await setCountdown(page, voice);
    await navTo(page, 'Timer');
    await page.waitForTimeout(500); // recordings are loaded in the background
    const result = await measureCountdown(page);
    expect(result.texts).toEqual(['…', '3', '2', '1', 'Let it', 'RIP'].slice(result.texts[0] === '…' ? 0 : 1));
    expect(Math.abs(result.threeToRip - expected)).toBeLessThan(TOLERANCE_MS);
    // The displayed time matches the time between "Rip" and the tap.
    expect(Math.abs(result.shownMinusMeasured)).toBeLessThan(100);
  });
}

test('Spielername: freie Eingabe und Liste bekannter Namen', async ({ page }) => {
  await setCountdown(page, 'Stumm');
  await navTo(page, 'Timer');
  await timeRun(page, 700, 'Anna');
  await timeRun(page, 700, 'Ben');

  const input = page.locator('.name-input input');
  await input.fill('');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Vorhandene Namen anzeigen' }).click();
  await expect(page.locator('.name-input .menu button')).toHaveText(['Ben', 'Anna']);
  await page.locator('.name-input .menu button').filter({ hasText: 'Anna' }).click();
  await expect(input).toHaveValue('Anna');

  await input.fill('Be');
  await expect(page.locator('.name-input .menu button')).toHaveText(['Ben']);
  await input.fill('Neuer Name');
  await expect(page.locator('.name-input .menu')).toHaveCount(0);
  await expect(input).toHaveValue('Neuer Name');
});

test('Zeit bearbeiten (Bey, Arena, Spieler) und löschen', async ({ page }) => {
  await ownParts(page, { blade: ['Dran Sword'], ratchet: ['3-60'], bit: ['Flat'] });
  await collectionTab(page, 'Arenen');
  await page.getByRole('textbox', { name: 'Name der Arena' }).fill('Zweite Arena');
  await page.getByRole('button', { name: '➕ Hinzufügen' }).click();
  await craftAndSave(page, 'Dran Sword', '3-60', 'Flat');
  await setCountdown(page, 'Stumm');
  await navTo(page, 'Timer');
  await chooseInSheet(page, page.locator('.combo-button'), 'Ohne Bey');
  await timeRun(page, 700, 'Anna');

  await page.getByRole('button', { name: '✏️ Bearbeiten' }).click();
  const editor = page.locator('dialog[open]').filter({ hasText: 'Zeit bearbeiten' });
  await editor.locator('.name-input input').fill('Ben');
  await page.keyboard.press('Escape'); // closes only the name list
  await expect(editor).toBeVisible();
  await chooseInSheet(page, editor.locator('.combo-button'), 'Dran Sword');
  await chooseInSheet(page, editor.locator('.arena-button'), 'Zweite Arena');
  await editor.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);

  // The time moved to the other arena: it is no longer listed for the first one.
  await expect(page.locator('.run')).toHaveCount(0);
  await chooseInSheet(page, page.locator('.arena-button'), 'Zweite Arena');
  await expect(page.locator('.run .info')).toContainText(['Dran Sword 3-60F Ben']);

  await page.locator('.run').click();
  await page.locator('dialog[open]').getByRole('button', { name: '🗑️ Löschen' }).click();
  await expect(page.locator('.run')).toHaveCount(0);
});

test('Arenen: Bestenliste getrennt, Arena wird gemerkt', async ({ page }) => {
  await navTo(page, 'Sammlung');
  await collectionTab(page, 'Arenen');
  await expect(page.locator('.row-button')).toContainText(['Xtreme Battle Set Beystadium Arena']);
  await page.getByRole('textbox', { name: 'Name der Arena' }).fill('Zweite Arena');
  await page.getByRole('button', { name: '➕ Hinzufügen' }).click();

  await setCountdown(page, 'Stumm');
  await navTo(page, 'Timer');
  await timeRun(page, 700);
  await timeRun(page, 900);
  await chooseInSheet(page, page.locator('.arena-button'), 'Zweite Arena');
  await expect(page.locator('.run')).toHaveCount(0);
  await timeRun(page, 700);
  await expect(page.locator('.result')).toContainText('Platz 1 von 1');
  await expect(page.locator('.run')).toHaveCount(1);

  await page.reload();
  await navTo(page, 'Timer');
  await expect(page.locator('.arena-button')).toHaveAttribute('aria-label', 'Arena: Zweite Arena');
  await chooseInSheet(page, page.locator('.arena-button'), 'Xtreme');
  await expect(page.locator('.run')).toHaveCount(2);

  await navTo(page, 'Mehr');
  expect(await texts(page.locator('.stat-tabs button'))).toEqual([
    '◎ Xtreme Battle Set Beystadium Arena', '◎ Zweite Arena', '🏆 Turniere',
  ]);
});
