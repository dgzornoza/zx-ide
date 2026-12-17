<script setup lang="ts">
import type { TilesMemoryUsage } from 'src/domain/code-generation/tiles/tiles-code-generation';
import DataRow from './DataRow.vue';
import ResultsSection from './ResultsSection.vue';

defineProps<{
  memoryUsage: TilesMemoryUsage;
  isCompressed: boolean;
  compressedByteCount?: number;
}>();
</script>

<template>
  <ResultsSection
    v-slot="{ formatByteCount, translate }"
    :total-bytes="memoryUsage.totalBytes"
    :is-compressed="isCompressed"
    :compressed-byte-count="compressedByteCount"
  >
    <DataRow data-test="total-tiles" :label="translate('totalTiles')" :value="memoryUsage.tileCount" />
    <DataRow data-test="memory-tiles" :label="translate('memoryTiles')" :value="formatByteCount(memoryUsage.bitmapBytes)" />
    <DataRow
      v-if="memoryUsage.attributeBytes > 0"
      data-test="memory-attributes"
      :label="translate('memoryAttributes')"
      :value="formatByteCount(memoryUsage.attributeBytes)"
    />
  </ResultsSection>
</template>
