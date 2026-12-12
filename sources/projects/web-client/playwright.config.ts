import { defineConfig, devices } from '@playwright/test';

// End-to-end tests of the webview pages: one spec per page (e2e/<page>.spec.ts), run in a plain browser
// against the Vite-served page with a fake VS Code bridge (e2e/support/webview-page.ts).
const port = 5173;

const isContinuousIntegration = !!process.env['CI'];

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: isContinuousIntegration,
  // One retry in the pipeline keeps an intermittent failure from blocking it; none locally
  retries: isContinuousIntegration ? 1 : 0,
  // The HTML report opens only on failure, and never in the pipeline, where opening it would leave the step waiting
  reporter: [['list'], ['html', { open: isContinuousIntegration ? 'never' : 'on-failure', outputFolder: 'playwright-report' }]],
  // Screenshot baselines are Linux only (the pipeline and `pnpm test:docker` run in the Playwright image):
  // rendering differs between operating systems, so other platforms skip the comparison.
  ignoreSnapshots: process.platform !== 'linux',
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'en-US',
    // The repository's test hook is `data-test` (see the component specs), not Playwright's default `data-testid`
    testIdAttribute: 'data-test',
    timezoneId: 'Europe/Madrid',
    // Evidence of every failure in test-results/, linked from the HTML report
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }],
  // Tests run against the production build, the one the extension serves: the dev server (`pnpm dev`) shows the
  // i18n keys instead of the texts, because `vue-i18n` is aliased to its runtime-only build (vite.config.ts).
  webServer: {
    command: `pnpm build && pnpm preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/extract-tiles.html`,
    reuseExistingServer: !isContinuousIntegration,
    timeout: 120_000,
  },
});
