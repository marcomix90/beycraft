import { expect, navTo, openApp, test } from './support';

test.use({ serviceWorkers: 'allow' });

test('PWA: Manifest, Service Worker und Offline-Betrieb inklusive Countdown-Aufnahmen', async ({ page, context }) => {
  await openApp(page);
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/beycraft/manifest.webmanifest');
  const manifest = await (await page.request.get('manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ name: 'Beycraft', start_url: '/beycraft/', display: 'standalone' });

  // Wait until the service worker has cached everything, then reload so it controls the page.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await navTo(page, 'Timer');
  await expect(page.locator('.launch')).toBeVisible();
  const sounds = await page.evaluate(async () =>
    Promise.all(['countdown-j.m4a', 'countdown-m.m4a'].map(async (f) => (await fetch(`sounds/${f}`)).ok)),
  );
  expect(sounds).toEqual([true, true]);
  await context.setOffline(false);
});
