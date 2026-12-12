<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{
  tileCount: number;
  bitmapBytes: number;
  attributeBytes: number;
}>();

const { t: translate } = useI18n();

const formattedBitmapBytes = computed(() => props.bitmapBytes.toLocaleString() + ' bytes');

const formattedAttributeBytes = computed(() => props.attributeBytes.toLocaleString() + ' bytes');

const hasAttributes = computed(() => props.attributeBytes > 0);
</script>

<template>
  <section class="w-full border border-[color:var(--border)] bg-[color:var(--card)] p-4">
    <h2 class="text-sm font-semibold">
      {{ translate('extract-tiles.resultsSectionTitle') }}
    </h2>
    <div class="mt-2 flex flex-col gap-2">
      <div>
        <span class="font-semibold">{{ translate('extract-tiles.totalTiles') }}</span>
        <span class="ml-2" data-test="total-tiles">{{ tileCount }}</span>
      </div>
      <div>
        <span class="font-semibold">{{ translate('extract-tiles.memoryBitmap') }}</span>
        <span class="ml-2">{{ formattedBitmapBytes }}</span>
      </div>
      <div v-if="hasAttributes" data-test="memory-attributes">
        <span class="font-semibold">{{ translate('extract-tiles.memoryAttributes') }}</span>
        <span class="ml-2">{{ formattedAttributeBytes }}</span>
      </div>
    </div>
  </section>
</template>
