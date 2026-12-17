// useCompressedByteCount
//
// Keeps the ZX0-compressed size of some data up to date while the user edits it.
// The size is `undefined` without data and while it is being measured, so the
// page never shows the size of data that has already changed.

import { measureCompressedByteCount } from 'src/helpers/zx0-compress';
import { readonly, ref, watch, type Ref } from 'vue';

/**
 * @param getData Reads the uncompressed data from reactive state; `undefined`
 * when there is nothing to measure.
 */
export function useCompressedByteCount(getData: () => Uint8Array | undefined): Readonly<Ref<number | undefined>> {
  const compressedByteCount = ref<number>();

  watch(
    getData,
    async (data, _previousData, onCleanup) => {
      const abortController = new AbortController();
      onCleanup(() => abortController.abort());

      compressedByteCount.value = undefined;
      if (data === undefined) return;

      const byteCount = await measureCompressedByteCount(data, abortController.signal);
      if (!abortController.signal.aborted) compressedByteCount.value = byteCount;
    },
    { immediate: true }
  );

  return readonly(compressedByteCount);
}
