import { expect, test } from '@playwright/test';
import { fixturePath } from './support/fixtures';
import { openWebviewPage, sendToWebview, waitForSentMessage } from './support/webview-page';

const mapFile = fixturePath('map-4x2.json');
const tilesetFile = fixturePath('tiles-16x16.asm');

test.describe('extract-map-tileset', () => {
  test('keeps Extract disabled until both files are loaded', async ({ page }) => {
    await openWebviewPage(page, 'extract-map-tileset');

    await page.getByLabel('Map file (.json)').setInputFiles(mapFile);

    await expect(page.getByRole('button', { name: 'Extract' })).toBeDisabled();
  });

  test('draws the map preview from the map and the tileset data', async ({ page }) => {
    await openWebviewPage(page, 'extract-map-tileset');

    await page.getByLabel('Map file (.json)').setInputFiles(mapFile);
    await page.getByLabel('Tiles data file (.asm)').setInputFiles(tilesetFile);

    await expect(page.getByRole('button', { name: 'Extract' })).toBeEnabled();
    await expect(page.getByTestId('map-preview')).toHaveScreenshot('map-preview.png');
  });

  test('reports a map that is not a Tiled JSON export', async ({ page }) => {
    await openWebviewPage(page, 'extract-map-tileset');

    await page.getByLabel('Map file (.json)').setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ not-json }'),
    });

    await expect(page.getByRole('listitem')).not.toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Extract' })).toBeDisabled();
  });

  test('sends the generated map files to the extension', async ({ page }) => {
    await openWebviewPage(page, 'extract-map-tileset', { projectType: 'z88dk' });
    await page.getByLabel('Map file (.json)').setInputFiles(mapFile);
    await page.getByLabel('Tiles data file (.asm)').setInputFiles(tilesetFile);

    await page.getByRole('button', { name: 'Extract' }).click();

    const writeFiles = await waitForSentMessage(page, 'writeFilesFromWebview');
    expect(writeFiles.codeFiles.map((file) => file.fileType).sort()).toEqual(['asm', 'binary', 'c-header']);
    await sendToWebview(page, { messageType: 'writeFilesResultFromExtension', success: true });
    await expect(page.getByRole('status')).toHaveText('Files saved to your workspace.');
  });

  test('names the missing field of an incomplete map', async ({ page }) => {
    await openWebviewPage(page, 'extract-map-tileset');

    await page
      .getByLabel('Map file (.json)')
      .setInputFiles({ name: 'map.json', mimeType: 'application/json', buffer: Buffer.from('{ "exporterVersion": "1.0.0" }') });

    await expect(page.getByText('Missing or invalid required field: tileset.')).toBeVisible();
  });
});
