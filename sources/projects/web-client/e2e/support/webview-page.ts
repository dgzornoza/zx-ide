import { expect, type Page } from '@playwright/test';
import type { ExtensionToWebviewMessage, MessageOfType, WebviewToExtensionMessage } from 'externalShared/bridge-messages';
import type { ProjectType } from 'externalShared/infrastructure';

/** The webview pages built by Vite, one HTML entry each. */
export type WebviewPageName = 'extract-tiles' | 'extract-sprites' | 'extract-map-tileset' | 'create-tiles' | 'create-sprites';

type FakeBridgeWindow = Window & { zxIdeSentMessages: WebviewToExtensionMessage[] };

/**
 * Opens a webview page in a plain browser with a fake VS Code bridge.
 *
 * The fake `acquireVsCodeApi` records every message the page posts to the extension, so a test can read them
 * with `sentMessages` / `waitForSentMessage`. Resolves once the page has posted `readyFromWebview`; with
 * `projectType` it then answers with `initFromExtension`, as the extension does.
 */
export async function openWebviewPage(page: Page, pageName: WebviewPageName, options: { projectType?: ProjectType } = {}): Promise<void> {
  await page.addInitScript(() => {
    const fakeBridgeWindow = window as unknown as FakeBridgeWindow;
    fakeBridgeWindow.zxIdeSentMessages = [];
    Object.assign(window, {
      acquireVsCodeApi: () => ({
        postMessage: (message: WebviewToExtensionMessage) => fakeBridgeWindow.zxIdeSentMessages.push(message),
      }),
    });
  });
  await page.goto(`/${pageName}.html`);
  await waitForSentMessage(page, 'readyFromWebview');
  if (options.projectType !== undefined) {
    await sendToWebview(page, { messageType: 'initFromExtension', projectType: options.projectType });
  }
}

/** Every message the page has posted to the extension, oldest first. */
export function sentMessages(page: Page): Promise<WebviewToExtensionMessage[]> {
  return page.evaluate(() => (window as unknown as FakeBridgeWindow).zxIdeSentMessages);
}

/** Waits until the page posts a message of `messageType` and returns the newest one. */
export async function waitForSentMessage<TMessageType extends WebviewToExtensionMessage['messageType']>(
  page: Page,
  messageType: TMessageType
): Promise<MessageOfType<WebviewToExtensionMessage, TMessageType>> {
  let found: MessageOfType<WebviewToExtensionMessage, TMessageType> | undefined;
  await expect
    .poll(
      async () => {
        const messages = await sentMessages(page);
        found = [...messages]
          .reverse()
          .find((message): message is MessageOfType<WebviewToExtensionMessage, TMessageType> => message.messageType === messageType);
        return found !== undefined;
      },
      { message: `the page posts ${messageType}` }
    )
    .toBe(true);
  return found as MessageOfType<WebviewToExtensionMessage, TMessageType>;
}

/** Posts `message` to the page the way the extension does (`webview.postMessage` → `window` `message` event). */
export async function sendToWebview(page: Page, message: ExtensionToWebviewMessage): Promise<void> {
  await page.evaluate((messageToSend) => window.postMessage(messageToSend, '*'), message);
}

/**
 * Lists `assetPath` as the only workspace asset, selects it in the source dropdown and answers the read request
 * with `content`, as the extension does when the user picks an image (extract-tiles, extract-sprites).
 */
export async function loadWorkspaceAsset(page: Page, assetPath: string, content: Buffer): Promise<void> {
  await sendToWebview(page, {
    messageType: 'assetsListFromExtension',
    assets: [{ path: assetPath, configurationExists: false }],
  });
  await page.getByLabel('Source image').selectOption(assetPath);
  const request = await waitForSentMessage(page, 'readAssetRequestFromWebview');
  await sendToWebview(page, {
    messageType: 'readAssetResponseFromExtension',
    path: request.path,
    requestId: request.requestId,
    contentBase64: content.toString('base64'),
  });
}

/** Size in bytes of the compressed `.bin` file among the last files the page sent to the extension. */
export async function sentBinaryByteCount(page: Page): Promise<number> {
  const { codeFiles } = await waitForSentMessage(page, 'writeFilesFromWebview');
  const binaryFile = codeFiles.find((file) => file.fileType === 'binary');
  return Buffer.from(binaryFile?.content ?? '', 'base64').length;
}
