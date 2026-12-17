// Unit tests for useExtractSprites
//
// Pins the `setSourceImage(path, bytes)` contract: state.source is the basename
// of the path, currentImageFile is a File with that basename, extractSpritesFromFile
// is called exactly once, and the ZXP branch delegates to convertZxpFileToImageFile.
// State (sprites, spriteFlags) is left untouched across image switches.

// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';

import { DomainError } from 'src/domain/domain-error';
import { convertZxpFileToImageFile, extractSpritesFromFile } from 'src/helpers/image-utils';
import { compress } from 'src/helpers/zx0-compress';

vi.mock('src/helpers/image-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('src/helpers/image-utils')>();
  return {
    ...actual,
    extractSpritesFromFile: vi.fn(),
    convertZxpFileToImageFile: vi.fn(),
  };
});

import { i18n } from 'src/i18n';
import { useExtractSprites } from 'src/extract-sprites/composables/useExtractSprites';

const mockedExtractSpritesFromFile = vi.mocked(extractSpritesFromFile);
const mockedConvertZxpFileToImageFile = vi.mocked(convertZxpFileToImageFile);

interface SpritesApi {
  state: { source: string; sprites: unknown[] };
  memoryUsage: { value: { spriteCount: number; frameCount: number; spriteBytes: number; totalBytes: number } };
  compressedByteCount: { value: number | undefined };
  updateSprite(spriteIndex: number, changes: { width?: number; height?: number }): void;
  currentImageFile: { value: File | undefined };
  setSourceImage(path: string, bytes: Uint8Array): Promise<void>;
  setMapFile(file: File): Promise<void>;
  status: { value: { type: string; text: string } | undefined };
  showAssetRequestError(error: unknown): void;
}

function setupHarness() {
  let api!: SpritesApi;
  const Host = defineComponent({
    setup() {
      api = useExtractSprites() as unknown as SpritesApi;
      return () => h('div');
    },
  });
  const wrapper = mount(Host, { global: { plugins: [i18n] } });
  return {
    wrapper,
    get api() {
      return api;
    },
  };
}

import { mount } from '@vue/test-utils';

// jsdom's File has no text(); the composables read .cfg files only through it
function createConfigurationFile(content: string): File {
  const file = new File([content], 'graphics.cfg');
  Object.defineProperty(file, 'text', { value: () => Promise.resolve(content) });
  return file;
}

describe('useExtractSprites', () => {
  beforeEach(() => {
    mockedExtractSpritesFromFile.mockReset();
    mockedConvertZxpFileToImageFile.mockReset();
    mockedExtractSpritesFromFile.mockResolvedValue([]);
  });

  it('setSourceImage (PNG path) sets state.source to the basename, currentImageFile to a PNG File, and calls extractSpritesFromFile once', async () => {
    const { api } = setupHarness();
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

    await api.setSourceImage('characters/player.png', pngBytes);

    expect(api.state.source).toBe('characters/player.png');
    const file = api.currentImageFile.value;
    expect(file).toBeInstanceOf(File);
    expect(file?.name).toBe('player.png');
    expect(file?.type).toBe('image/png');
    expect(mockedExtractSpritesFromFile).toHaveBeenCalledTimes(1);
  });

  it('setSourceImage (ZXP path) wraps bytes in a File and delegates to convertZxpFileToImageFile', async () => {
    const { api } = setupHarness();
    const zxpBytes = new Uint8Array([0x01, 0x02, 0x03]);
    const convertedFile = new File([new Uint8Array([0xff])], 'tileset.png', {
      type: 'image/png',
    });
    mockedConvertZxpFileToImageFile.mockResolvedValue(convertedFile);

    await api.setSourceImage('characters/tileset.zxp', zxpBytes);

    expect(mockedConvertZxpFileToImageFile).toHaveBeenCalledTimes(1);
    const zxpFileArgument = mockedConvertZxpFileToImageFile.mock.calls[0][0];
    expect(zxpFileArgument).toBeInstanceOf(File);
    expect(zxpFileArgument.name).toBe('tileset.zxp');

    expect(api.currentImageFile.value).toBe(convertedFile);
    expect(api.state.source).toBe('characters/tileset.zxp');
  });

  it('setSourceImage preserves state.sprites and state.source when switching images', async () => {
    const { api } = setupHarness();
    const before = JSON.parse(JSON.stringify(api.state.sprites));

    await api.setSourceImage('first.png', new Uint8Array([0x01]));
    const afterFirst = JSON.parse(JSON.stringify(api.state.sprites));

    api.state.sprites.push({
      _id: 'fake',
      name: 'hero',
      width: 8,
      height: 8,
      frames: [{ x: 0, y: 0 }],
    });
    const beforeSwitch = JSON.parse(JSON.stringify(api.state.sprites));

    await api.setSourceImage('second.png', new Uint8Array([0x02]));

    expect(api.state.sprites).toEqual(beforeSwitch);
    expect(api.state.source).toBe('second.png');
    expect(before).toEqual(afterFirst);
  });

  it('reports the memory of the sprites', async () => {
    const { api } = setupHarness();

    await api.setSourceImage('player.png', new Uint8Array([0x01]));
    api.updateSprite(0, { width: 16, height: 16 });

    expect(api.memoryUsage.value).toEqual({ spriteCount: 1, frameCount: 1, spriteBytes: 32, totalBytes: 32 });
  });

  it('measures the compressed size of the pixels cut from the image', async () => {
    const { api } = setupHarness();
    mockedExtractSpritesFromFile.mockResolvedValue([[new Array(64).fill(true)]]);

    await api.setSourceImage('player.png', new Uint8Array([0x01]));

    await vi.waitFor(() => expect(api.compressedByteCount.value).toBe(compress(new Uint8Array(8).fill(0xff)).data.length));
  });

  it('cuts the sprites again when their size changes and ignores the cut it replaces', async () => {
    const { api } = setupHarness();
    const bitmaskFromReplacedCut = Array.from({ length: 128 }, (_, pixelIndex) => pixelIndex % 3 === 0);
    let finishFirstCut!: (bitmasks: boolean[][][]) => void;
    mockedExtractSpritesFromFile.mockReturnValueOnce(new Promise((resolve) => (finishFirstCut = resolve)));
    mockedExtractSpritesFromFile.mockResolvedValue([[new Array(128).fill(true)]]);
    await api.setSourceImage('player.png', new Uint8Array([0x01]));

    api.updateSprite(0, { height: 16 });
    const expectedByteCount = compress(new Uint8Array(16).fill(0xff)).data.length;
    await vi.waitFor(() => expect(api.compressedByteCount.value).toBe(expectedByteCount));
    finishFirstCut([[bitmaskFromReplacedCut]]);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(api.compressedByteCount.value).toBe(expectedByteCount);
  });

  it('shows the source load error when the sprites cannot be cut from the image', async () => {
    const { api } = setupHarness();
    mockedExtractSpritesFromFile.mockRejectedValue(new Error('decode failure'));

    await api.setSourceImage('player.png', new Uint8Array([0x01]));

    await vi.waitFor(() => expect(api.status.value).toEqual({ type: 'error', text: i18n.global.t('extract-sprites.errorSourceFileLoad') }));
  });

  it('restores the sprites of a valid .cfg file', async () => {
    const { api } = setupHarness();
    const sprite = { name: 'player', width: 16, height: 16, frames: [{ x: 0, y: 0 }] };

    await api.setMapFile(createConfigurationFile(JSON.stringify({ type: 'sprites', spriteFlags: 1, sprites: [sprite] })));

    expect(api.state.sprites).toEqual([{ ...sprite, _id: expect.any(String) }]);
    expect(api.status.value).toBeUndefined();
  });

  it('rejects a .cfg file with an invalid sprite and keeps the current sprites', async () => {
    const { api } = setupHarness();
    const invalidSprite = { name: 'player', width: 16, height: 16 };
    const spritesBefore = JSON.parse(JSON.stringify(api.state.sprites));

    await api.setMapFile(createConfigurationFile(JSON.stringify({ type: 'sprites', sprites: [invalidSprite] })));

    expect(api.state.sprites).toEqual(spritesBefore);
    expect(api.status.value?.type).toBe('error');
  });

  it('shows a failed asset request in the status banner with the asset path', () => {
    const { api } = setupHarness();

    api.showAssetRequestError(new DomainError('errorAssetRequestTimeout', ['assets/hud.png']));

    expect(api.status.value).toEqual({
      type: 'error',
      text: i18n.global.t('extract-sprites.errorAssetRequestTimeout', { path: 'assets/hud.png' }),
    });
  });

  it('shows the source load error when the asset request fails without a domain error', () => {
    const { api } = setupHarness();

    api.showAssetRequestError(new TypeError('bridge failure'));

    expect(api.status.value).toEqual({ type: 'error', text: i18n.global.t('extract-sprites.errorSourceFileLoad') });
  });
});
