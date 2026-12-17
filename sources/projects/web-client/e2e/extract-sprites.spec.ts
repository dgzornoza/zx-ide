import { expect, test } from '@playwright/test';
import { readFixture } from './support/fixtures';
import { loadWorkspaceAsset, openWebviewPage, sendToWebview, sentBinaryByteCount, waitForSentMessage } from './support/webview-page';

const spritesImage = readFixture('tiles-16x16.png');

test.describe('extract-sprites', () => {
  test('keeps Create disabled until an image is loaded', async ({ page }) => {
    await openWebviewPage(page, 'extract-sprites');

    await expect(page.getByRole('button', { name: 'Create' })).toBeDisabled();
  });

  test('cuts the frame at the given position from the loaded image', async ({ page }) => {
    await openWebviewPage(page, 'extract-sprites');
    await loadWorkspaceAsset(page, 'assets/sprites.png', spritesImage);

    await page.getByLabel('Name').fill('hero');
    await page.getByLabel('Width (px)').fill('8');
    await page.getByLabel('Height (px)').fill('8');
    await page.getByLabel('X', { exact: true }).fill('8');
    await page.getByLabel('Y', { exact: true }).fill('0');

    await expect(page.getByRole('img', { name: 'Frame 1', exact: true })).toHaveScreenshot('frame-1.png');
  });

  test('sends the generated sprite files to the extension', async ({ page }) => {
    await openWebviewPage(page, 'extract-sprites', { projectType: 'z88dk' });
    await loadWorkspaceAsset(page, 'assets/sprites.png', spritesImage);
    await page.getByLabel('Name').fill('hero');
    await page.getByLabel('Width (px)').fill('8');
    await page.getByLabel('Height (px)').fill('8');

    await page.getByRole('button', { name: 'Create' }).click();

    const writeFiles = await waitForSentMessage(page, 'writeFilesFromWebview');
    expect(writeFiles.codeFiles.map((file) => file.fileName).sort()).toEqual(['sprites.asm', 'sprites.bin', 'sprites.cfg', 'sprites.h']);
    const header = writeFiles.codeFiles.find((file) => file.fileType === 'c-header');
    expect(header?.content).toMatch(/SPRITES_TOTAL_SIZE\s+8u/);
    const configuration = writeFiles.codeFiles.find((file) => file.fileType === 'map');
    expect(configuration?.content).toContain('"hero"');
    await sendToWebview(page, { messageType: 'writeFilesResultFromExtension', success: true });
    await expect(page.getByRole('status')).toHaveText('Files saved to your workspace.');
  });

  test('shows the memory of the sprites and the size of the compressed file it creates', async ({ page }) => {
    await openWebviewPage(page, 'extract-sprites', { projectType: 'z88dk' });
    await loadWorkspaceAsset(page, 'assets/sprites.png', spritesImage);
    await page.getByLabel('Name').fill('hero');
    await page.getByRole('button', { name: 'Add frame' }).click();
    await page.getByLabel('Width (px)').fill('16');

    await expect(page.getByRole('region', { name: 'Project' })).toContainText('ZX0');
    await expect(page.getByTestId('total-sprites')).toHaveText('1');
    await expect(page.getByTestId('total-frames')).toHaveText('2');
    await expect(page.getByTestId('memory-sprites')).toHaveText('32 bytes');
    await expect(page.getByTestId('memory-total')).toHaveText('32 bytes');

    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByTestId('compressed-size')).toHaveText(`${await sentBinaryByteCount(page)} bytes`);
  });

  test('shows an ASM project without compression', async ({ page }) => {
    await openWebviewPage(page, 'extract-sprites', { projectType: 'sjasmplus' });

    const projectSection = page.getByRole('region', { name: 'Project' });
    await expect(projectSection).toContainText('ASM');
    await expect(projectSection).not.toContainText('ZX0');
  });
});
