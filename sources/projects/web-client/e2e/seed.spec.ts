import { expect, test } from '@playwright/test';
import { openWebviewPage } from './support/webview-page';

// Seed of the Playwright agents (planner, generator, healer): leaves a webview page open with the fake VS Code bridge.
test('opens a webview page with the fake VS Code bridge', async ({ page }) => {
  await openWebviewPage(page, 'extract-tiles');

  await expect(page.getByLabel('Source image')).toBeVisible();
});
