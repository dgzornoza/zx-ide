<script setup lang="ts">
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import SectionPanel from 'src/shared/components/SectionPanel.vue';
import TileGallery from 'src/shared/components/TileGallery.vue';

const translate = createTranslationPrefixFn('create-tiles');

defineProps<{
  previews: string[];
}>();

const emit = defineEmits<{
  removeTile: [index: number];
}>();
</script>

<template>
  <SectionPanel :title="translate('sectionTiles')" :hint="translate('tilesHint')">
    <TileGallery :previews="previews" :action-tooltip="translate('tileRemoveTooltip')" @tile-action="emit('removeTile', $event)" />

    <p v-if="previews.length === 0" class="mt-4 text-xs text-[color:var(--ink-soft)]">
      {{ translate('noTilesYet') }}
    </p>
  </SectionPanel>
</template>
