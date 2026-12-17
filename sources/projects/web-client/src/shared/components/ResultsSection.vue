<script setup lang="ts">
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import { computed } from 'vue';
import DataRow from './DataRow.vue';
import SectionPanel from './SectionPanel.vue';

const props = defineProps<{
  /** Uncompressed size of the data, every part included. */
  totalBytes: number;
  /** Whether the project compresses the generated data. */
  isCompressed: boolean;
  /** Size of the compressed file; `undefined` while it is being calculated. */
  compressedByteCount?: number;
}>();

const translate = createTranslationPrefixFn('resultsSection');

const formatByteCount = (byteCount: number) => `${byteCount.toLocaleString()} ${translate('byteUnit')}`;

const compressedSize = computed(() =>
  props.compressedByteCount === undefined ? translate('calculating') : formatByteCount(props.compressedByteCount)
);
</script>

<template>
  <SectionPanel :title="translate('title')">
    <dl class="mt-4 space-y-1 text-sm">
      <!-- Rows specific to the kind of graphic -->
      <slot :format-byte-count="formatByteCount" :translate="translate" />
      <DataRow data-test="memory-total" :label="translate('memoryTotal')" :value="formatByteCount(totalBytes)" />
      <DataRow v-if="isCompressed" data-test="compressed-size" :label="translate('compressedSize')" :value="compressedSize" />
    </dl>
  </SectionPanel>
</template>
