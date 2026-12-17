// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import { useCreateSprites } from 'src/create-sprites/composables/useCreateSprites';
import { i18n } from 'src/i18n';
import { SpriteFlags } from 'src/shared/models/spriteDefinition';

function setupHarness() {
  let api!: ReturnType<typeof useCreateSprites>;
  const Host = defineComponent({
    setup() {
      api = useCreateSprites();
      return () => h('div');
    },
  });
  mount(Host, { global: { plugins: [i18n] } });
  return api;
}

describe('useCreateSprites', () => {
  it('reports the memory of the sprites that have frames', () => {
    const api = setupHarness();

    api.addFrame(new Array(64).fill(true), 8, 8, '');
    api.addFrame(new Array(64).fill(false), 8, 8, '');
    api.addSprite();

    expect(api.memoryUsage.value).toEqual({ spriteCount: 1, frameCount: 2, spriteBytes: 16, totalBytes: 16 });
  });

  it('counts the mask in the sprite memory', () => {
    const api = setupHarness();
    api.addFrame(new Array(64).fill(true), 8, 8, '');

    api.spriteFlags.value = SpriteFlags.UseMask;

    expect(api.memoryUsage.value.spriteBytes).toBe(16);
  });
});
