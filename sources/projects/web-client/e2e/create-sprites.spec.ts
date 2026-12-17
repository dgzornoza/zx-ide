import { expect, test } from '@playwright/test';
import { openWebviewPage, sendToWebview, sentBinaryByteCount, waitForSentMessage } from './support/webview-page';

const diagonalFrame = ['10000000', '01000000', '00100000', '00010000', '00001000', '00000100', '00000010', '00000001'].join('\n');

test.describe('create-sprites', () => {
  test('keeps Create disabled until a sprite has a frame', async ({ page }) => {
    await openWebviewPage(page, 'create-sprites');

    await expect(page.getByRole('button', { name: 'Create' })).toBeDisabled();
  });

  test('adds the typed frame to the active sprite', async ({ page }) => {
    await openWebviewPage(page, 'create-sprites');

    await page.getByLabel('Binary matrix').fill(diagonalFrame);
    await page.getByTestId('binary-input-panel').getByRole('button', { name: 'Add frame' }).click();

    await expect(page.getByRole('img', { name: 'Frame 1', exact: true })).toHaveScreenshot('frame-1.png');
  });

  test('sends the generated sprite files to the extension', async ({ page }) => {
    await openWebviewPage(page, 'create-sprites', { projectType: 'sjasmplus' });
    await page.getByLabel('Binary matrix').fill(diagonalFrame);
    await page.getByTestId('binary-input-panel').getByRole('button', { name: 'Add frame' }).click();

    await page.getByRole('button', { name: 'Create' }).click();

    const writeFiles = await waitForSentMessage(page, 'writeFilesFromWebview');
    expect(writeFiles.codeFiles.map((file) => file.fileType)).toContain('asm');
    await sendToWebview(page, { messageType: 'writeFilesResultFromExtension', success: true });
    await expect(page.getByRole('status')).toHaveText('Files saved to your workspace.');
  });

  test('shows the memory of the sprites and the size of the compressed file it creates', async ({ page }) => {
    await openWebviewPage(page, 'create-sprites', { projectType: 'z88dk' });
    await page.getByLabel('Binary matrix').fill(diagonalFrame);
    await page.getByTestId('binary-input-panel').getByRole('button', { name: 'Add frame' }).click();

    await expect(page.getByRole('region', { name: 'Project' })).toContainText('ZX0');
    await expect(page.getByTestId('memory-sprites')).toHaveText('8 bytes');
    await page.getByLabel('Use mask').check();

    await expect(page.getByTestId('total-sprites')).toHaveText('1');
    await expect(page.getByTestId('total-frames')).toHaveText('1');
    await expect(page.getByTestId('memory-total')).toHaveText('16 bytes');

    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByTestId('compressed-size')).toHaveText(`${await sentBinaryByteCount(page)} bytes`);
  });

  test('shows an ASM project without compression', async ({ page }) => {
    await openWebviewPage(page, 'create-sprites', { projectType: 'sjasmplus' });

    const projectSection = page.getByRole('region', { name: 'Project' });
    await expect(projectSection).toContainText('ASM');
    await expect(projectSection).not.toContainText('ZX0');
  });
});
