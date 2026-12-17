// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, shallowRef, watch } from 'vue';

import { compress } from 'src/helpers/zx0-compress';
import { useCompressedByteCount } from 'src/shared/composables/useCompressedByteCount';

const firstData = new Uint8Array(64).fill(0xaa);
const secondData = Uint8Array.from({ length: 512 }, (_, index) => index & 0xff);

function setupHarness(initialData: Uint8Array | undefined) {
  const data = shallowRef(initialData);
  let compressedByteCount!: ReturnType<typeof useCompressedByteCount>;
  const Host = defineComponent({
    setup() {
      compressedByteCount = useCompressedByteCount(() => data.value);
      return () => h('div');
    },
  });
  const wrapper = mount(Host);
  return { data, compressedByteCount, wrapper };
}

describe('useCompressedByteCount', () => {
  it('measures the compressed size of the data', async () => {
    const { compressedByteCount } = setupHarness(firstData);

    await vi.waitFor(() => expect(compressedByteCount.value).toBe(compress(firstData).data.length));
  });

  it('forgets the previous size as soon as the data changes and then measures the new data', async () => {
    const { data, compressedByteCount } = setupHarness(firstData);
    await vi.waitFor(() => expect(compressedByteCount.value).toBeDefined());

    const shownSizes: (number | undefined)[] = [];
    watch(compressedByteCount, (byteCount) => shownSizes.push(byteCount), { flush: 'sync' });

    data.value = secondData;

    await vi.waitFor(() => expect(shownSizes).toEqual([undefined, compress(secondData).data.length]));
  });

  it('never shows the size of data replaced while it was being measured', async () => {
    const { data, compressedByteCount } = setupHarness(secondData);

    data.value = firstData;

    await vi.waitFor(() => expect(compressedByteCount.value).toBeDefined());
    expect(compressedByteCount.value).toBe(compress(firstData).data.length);
  });

  it('has no size without data', async () => {
    const { data, compressedByteCount } = setupHarness(firstData);
    await vi.waitFor(() => expect(compressedByteCount.value).toBeDefined());

    data.value = undefined;
    await nextTick();

    expect(compressedByteCount.value).toBeUndefined();
  });
});
