import { expect, test } from '@playwright/test';
import { readFixture } from './support/fixtures';
import { loadWorkspaceAsset, openWebviewPage, sendToWebview, sentBinaryByteCount, waitForSentMessage } from './support/webview-page';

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

  test('shows the memory of the tiles and the size of the compressed file it creates', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles', { projectType: 'z88dk' });
    await loadWorkspaceAsset(page, 'assets/tiles-16x16.png', tilesImage);

    await expect(page.getByRole('region', { name: 'Project' })).toContainText('ZX0');
    await expect(page.getByTestId('memory-tiles')).toHaveText('32 bytes');
    await expect(page.getByTestId('memory-total')).toHaveText('32 bytes');

    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByTestId('compressed-size')).toHaveText(`${await sentBinaryByteCount(page)} bytes`);
  });

  test('adds the attributes of a ZX-Paintbrush image to the total memory', async ({ page }) => {
    const paintbrushImage = ['ZX-Paintbrush image', '', ...Array.from({ length: 8 }, () => '1111000011110000'), '', '07 46', ''].join('\n');
    await openWebviewPage(page, 'extract-tiles', { projectType: 'sjasmplus' });

    await loadWorkspaceAsset(page, 'assets/tiles.zxp', Buffer.from(paintbrushImage));

    await expect(page.getByTestId('memory-tiles')).toHaveText('16 bytes');
    await expect(page.getByTestId('memory-attributes')).toHaveText('2 bytes');
    await expect(page.getByTestId('memory-total')).toHaveText('18 bytes');
    await expect(page.getByTestId('compressed-size')).toBeHidden();
  });

  test('shows an ASM project without compression', async ({ page }) => {
    await openWebviewPage(page, 'extract-tiles', { projectType: 'sjasmplus' });

    const projectSection = page.getByRole('region', { name: 'Project' });
    await expect(projectSection).toContainText('ASM');
    await expect(projectSection).not.toContainText('ZX0');
  });
});
