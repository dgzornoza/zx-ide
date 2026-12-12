import { expect, test } from '@playwright/test';
import { readFixture } from './support/fixtures';
import { loadWorkspaceAsset, openWebviewPage, sendToWebview, waitForSentMessage } from './support/webview-page';

const tilesImage = readFixture('tiles-16x16.png');

test.describe('extract-tiles', () => {
  test('lists the workspace images and asks the extension to read the selected one', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles');
    await sendToWebview(page, {
      messageType: 'assetsListFromExtension',
      assets: [{ path: 'assets/tiles-16x16.png', configurationExists: false }],
    });

    await page.getByLabel('Source image').selectOption('assets/tiles-16x16.png');

    const request = await waitForSentMessage(page, 'readAssetRequestFromWebview');
    expect(request.path).toBe('assets/tiles-16x16.png');
  });

  test('shows a banner when the workspace has no images', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles');

    await sendToWebview(page, { messageType: 'assetsListFromExtension', assets: [], missing: true });

    await expect(page.getByTestId('missing-assets-banner')).toBeVisible();
    await expect(page.getByLabel('Source image')).toBeDisabled();
  });

  test('splits the selected image into tiles and previews them', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles');

    await loadWorkspaceAsset(page, 'assets/tiles-16x16.png', tilesImage);

    await expect(page.getByTestId('tiles-count')).toHaveText('4');
    await expect(page.getByTestId('total-tiles')).toHaveText('4');
    await expect(page.getByTestId('tile-gallery').getByRole('img')).toHaveCount(4);
    await expect(page.getByTestId('tile-gallery')).toHaveScreenshot('tile-gallery.png');
  });

  test('leaves the first tile out of the results when it is excluded', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles');
    await loadWorkspaceAsset(page, 'assets/tiles-16x16.png', tilesImage);

    await page.getByRole('button', { name: 'Exclude tile from output' }).first().click();

    await expect(page.getByTestId('total-tiles')).toHaveText('3');
    await expect(page.getByRole('button', { name: 'Include tile in output' })).toHaveCount(1);
  });

  test('sends the generated files to the extension and shows the result', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles', { projectType: 'sjasmplus' });
    await loadWorkspaceAsset(page, 'assets/tiles-16x16.png', tilesImage);

    await page.getByRole('button', { name: 'Create' }).click();

    const writeFiles = await waitForSentMessage(page, 'writeFilesFromWebview');
    expect(writeFiles.codeFiles.map((file) => file.fileType)).toContain('asm');
    expect(writeFiles.codeFiles.every((file) => file.fileName.startsWith('assets/'))).toBe(true);
    await sendToWebview(page, { messageType: 'writeFilesResultFromExtension', success: true });
    await expect(page.getByRole('status')).toHaveText('Files saved to your workspace.');
  });
});
