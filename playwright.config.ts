import { defineConfig } from '@playwright/test';

// Browser tests (e2e/). They use the installed Google Chrome (also preinstalled on the
// GitHub runners), so no browser download is needed. Run with `npm run test:e2e`.
const port = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${port}/beycraft/`,
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
    locale: 'de-DE',
    // Service workers only where a test needs them (pwa.spec.ts); avoids cached app versions.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
  },
  webServer: {
    // In CI the workflow builds first; locally the tests build the current state.
    command: process.env.CI
      ? `npm run preview -- --port ${port} --strictPort`
      : `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}/beycraft/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
