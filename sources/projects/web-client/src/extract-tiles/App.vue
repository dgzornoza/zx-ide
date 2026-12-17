<script setup lang="ts">
import AssetsSourceSection from 'src/shared/components/AssetsSourceSection.vue';
import PageLayout from 'src/shared/components/PageLayout.vue';
import ProjectSection from 'src/shared/components/ProjectSection.vue';
import TilesResultsSection from 'src/shared/components/TilesResultsSection.vue';
import { useAssetsBridge } from 'src/shared/composables/useAssetsBridge';
import TilesSection from './components/TilesSection.vue';
import { useExtractTiles } from './composables/useExtractTiles';

const {
  state,
  status,
  codeGenerationType,
  useZx0Compression,
  memoryUsage,
  compressedByteCount,
  setSourceImage,
  showAssetRequestError,
  extractResources,
  toggleTileExclusion,
} = useExtractTiles();

const { assets, missing, requestAssetBytes } = useAssetsBridge();

async function onImageChanged(path: string) {
  try {
    await setSourceImage(path, await requestAssetBytes(path));
  } catch (error) {
    showAssetRequestError(error);
  }
}
</script>

<template>
  <PageLayout
    translation-namespace="extract-tiles"
    :status="status"
    :is-create-disabled="!state.source || missing"
    @create="extractResources"
  >
    <AssetsSourceSection
      v-model="state.source"
      :assets="assets"
      :missing="missing"
      translation-namespace="extract-tiles"
      @image-changed="onImageChanged"
    />

    <ProjectSection :code-generation-type="codeGenerationType" />

    <TilesSection
      v-if="state.source"
      v-model:tile-width="state.tiles.tileWidth"
      v-model:tile-height="state.tiles.tileHeight"
      :tiles="state.tiles"
      @toggle-tile-exclusion="toggleTileExclusion"
    />

    <TilesResultsSection
      v-if="state.tiles.count > 0"
      :memory-usage="memoryUsage"
      :is-compressed="useZx0Compression"
      :compressed-byte-count="compressedByteCount"
    />
  </PageLayout>
</template>
