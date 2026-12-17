import { expect, test } from '@playwright/test';
import { openWebviewPage, sendToWebview, sentBinaryByteCount, waitForSentMessage } from './support/webview-page';

const crossTile = ['00011000', '00011000', '00011000', '11111111', '11111111', '00011000', '00011000', '00011000'].join('\n');

test.describe('create-tiles', () => {
  test('previews the binary matrix while it is typed', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles');

    await page.getByLabel('Binary matrix').fill(crossTile);

    await expect(page.getByRole('img', { name: 'Bitmap preview' })).toHaveScreenshot('cross-preview.png');
  });

  test('rejects characters other than 0 and 1', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles');

    await page.getByLabel('Binary matrix').fill('0120\n0110');

    await expect(page.getByText('Only 0 and 1 are allowed. Remove any spaces or other characters.')).toBeVisible();
  });

  test('adds the tile to the collection and removes it again', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles');
    await page.getByLabel('Binary matrix').fill(crossTile);

    await page.getByRole('button', { name: 'Add tile' }).click();

    await expect(page.getByTestId('tile-gallery').getByRole('img')).toHaveCount(1);
    await page.getByRole('button', { name: 'Remove tile' }).click();
    await expect(page.getByText('No tiles added yet. Enter a binary matrix above and click Add tile.')).toBeVisible();
  });

  test('sends the generated files with the chosen name to the extension', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles', { projectType: 'sjasmplus' });
    await page.getByLabel('Binary matrix').fill(crossTile);
    await page.getByRole('button', { name: 'Add tile' }).click();
    await page.getByLabel('Name', { exact: true }).fill('hud');

    await page.getByRole('button', { name: 'Create' }).click();

    const writeFiles = await waitForSentMessage(page, 'writeFilesFromWebview');
    expect(writeFiles.codeFiles.map((file) => file.fileName)).toEqual(['hud.cfg', 'hud.asm']);
    const asmFile = writeFiles.codeFiles.find((file) => file.fileType === 'asm');
    expect(asmFile?.content).toContain('defb $18,$18,$18,$FF,$FF,$18,$18,$18');
    await sendToWebview(page, { messageType: 'writeFilesResultFromExtension', success: false, error: 'Disk full' });
    await expect(page.getByRole('status')).toContainText('Disk full');
  });

  test('shows the memory of the tiles and the size of the compressed file it creates', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles', { projectType: 'z88dk' });
    await page.getByLabel('Binary matrix').fill(crossTile);
    await page.getByRole('button', { name: 'Add tile' }).click();

    await expect(page.getByRole('region', { name: 'Project' })).toContainText('ZX0');
    await expect(page.getByTestId('total-tiles')).toHaveText('1');
    await expect(page.getByTestId('memory-total')).toHaveText('8 bytes');

    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByTestId('compressed-size')).toHaveText(`${await sentBinaryByteCount(page)} bytes`);
  });

  test('shows an ASM project without compression', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles', { projectType: 'sjasmplus' });

    const projectSection = page.getByRole('region', { name: 'Project' });
    await expect(projectSection).toContainText('ASM');
    await expect(projectSection).not.toContainText('ZX0');
  });

  test('rejects a tile whose size differs from the first one', async ({ page }) => {
    await openWebviewPage(page, 'create-tiles');
    await page.getByLabel('Binary matrix').fill(crossTile);
    await page.getByRole('button', { name: 'Add tile' }).click();

    await page.getByLabel('Binary matrix').fill('1010\n0101');
    await page.getByRole('button', { name: 'Add tile' }).click();

    await expect(page.getByRole('status')).toHaveText('Tile dimensions do not match the first tile.');
    await expect(page.getByTestId('total-tiles')).toHaveText('1');
  });
});
