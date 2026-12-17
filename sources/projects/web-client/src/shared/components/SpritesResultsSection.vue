<script setup lang="ts">
import type { SpritesMemoryUsage } from 'src/domain/code-generation/sprites/sprites-code-generation';
import DataRow from './DataRow.vue';
import ResultsSection from './ResultsSection.vue';

defineProps<{
  memoryUsage: SpritesMemoryUsage;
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
    <DataRow data-test="total-sprites" :label="translate('totalSprites')" :value="memoryUsage.spriteCount" />
    <DataRow data-test="total-frames" :label="translate('totalFrames')" :value="memoryUsage.frameCount" />
    <DataRow data-test="memory-sprites" :label="translate('memorySprites')" :value="formatByteCount(memoryUsage.spriteBytes)" />
  </ResultsSection>
</template>
