import { describe, expect, it } from 'vitest';

import { i18n } from 'src/i18n';

type MessageTree = { [key: string]: string | (() => string) | MessageTree };

function keyPaths(tree: MessageTree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'object' ? keyPaths(value, `${prefix}${key}.`) : [`${prefix}${key}`]
  );
}

describe('i18n messages', () => {
  it('defines the same keys in English and Spanish', () => {
    const englishKeys = keyPaths(i18n.global.getLocaleMessage('en') as MessageTree).sort();
    const spanishKeys = keyPaths(i18n.global.getLocaleMessage('es') as MessageTree).sort();

    expect(spanishKeys).toEqual(englishKeys);
  });

  it.each([
    ['en', 'Timed out while reading assets/hud.png from the workspace.'],
    ['es', 'Se agotó el tiempo al leer assets/hud.png del workspace.'],
  ] as const)('puts the parameters in the %s text', (locale, text) => {
    expect(i18n.global.t('extract-tiles.errorAssetRequestTimeout', { path: 'assets/hud.png' }, { locale })).toBe(text);
  });

  it('puts every parameter of a text with several in its place', () => {
    const text = i18n.global.t('extract-map-tileset.errorAsmTileCountMismatch', { maxIndex: '9', tileCount: '4' }, { locale: 'en' });

    expect(text).toBe('Map uses tile index 9, but ASM only provides 4 tiles.');
  });

  it.each([
    'resultsSection.title',
    'resultsSection.totalTiles',
    'resultsSection.totalSprites',
    'resultsSection.totalFrames',
    'resultsSection.memoryTiles',
    'resultsSection.memoryAttributes',
    'resultsSection.memorySprites',
    'resultsSection.memoryTotal',
    'resultsSection.compressedSize',
    'resultsSection.byteUnit',
    'resultsSection.calculating',
    'codeGenerationInfo.sectionTitle',
    'codeGenerationInfo.projectTypeLabel',
    'codeGenerationInfo.compressionLabel',
    'extract-tiles.errorSourceFileLoad',
    'extract-tiles.errorAssetRequestTimeout',
    'extract-tiles.errorAssetRequestCancelled',
    'extract-sprites.errorAssetRequestTimeout',
    'extract-sprites.errorAssetRequestCancelled',
    'extract-map-tileset.errorLayerDataLengthMismatch',
  ])('defines %s, a key the pages use', (key) => {
    expect(i18n.global.te(key, 'en')).toBe(true);
  });
});
