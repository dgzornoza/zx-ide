// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import { useCreateTiles } from 'src/create-tiles/composables/useCreateTiles';
import { i18n } from 'src/i18n';

function setupHarness() {
  let api!: ReturnType<typeof useCreateTiles>;
  const Host = defineComponent({
    setup() {
      api = useCreateTiles();
      return () => h('div');
    },
  });
  mount(Host, { global: { plugins: [i18n] } });
  return api;
}

describe('useCreateTiles', () => {
  it('reports the memory of the added tiles and updates it when one is removed', () => {
    const api = setupHarness();

    api.addTile(new Array(64).fill(true), 8, 8, '');
    api.addTile(new Array(64).fill(false), 8, 8, '');
    expect(api.memoryUsage.value).toEqual({ tileCount: 2, bitmapBytes: 16, attributeBytes: 0, totalBytes: 16 });

    api.removeTile(0);
    expect(api.memoryUsage.value).toEqual({ tileCount: 1, bitmapBytes: 8, attributeBytes: 0, totalBytes: 8 });
  });

  it('rejects a tile whose size differs from the first one and keeps the collection', () => {
    const api = setupHarness();
    api.addTile(new Array(64).fill(true), 8, 8, '');

    api.addTile(new Array(128).fill(true), 16, 8, '');

    expect(api.memoryUsage.value.tileCount).toBe(1);
    expect(api.status.value).toEqual({ type: 'error', text: i18n.global.t('create-tiles.errorDimensionMismatch') });
  });

  it('clears the error when a tile of the right size is added', () => {
    const api = setupHarness();
    api.addTile(new Array(64).fill(true), 8, 8, '');
    api.addTile(new Array(128).fill(true), 16, 8, '');

    api.addTile(new Array(64).fill(false), 8, 8, '');

    expect(api.status.value).toBeUndefined();
  });

  it('accepts another size once the collection is empty again', () => {
    const api = setupHarness();
    api.addTile(new Array(64).fill(true), 8, 8, '');
    api.removeTile(0);

    api.addTile(new Array(128).fill(true), 16, 8, '');

    expect(api.memoryUsage.value).toEqual({ tileCount: 1, bitmapBytes: 16, attributeBytes: 0, totalBytes: 16 });
  });
});
