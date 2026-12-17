<script setup lang="ts">
import BinaryInputPanel from 'src/shared/components/BinaryInputPanel.vue';
import OutputNameField from 'src/shared/components/OutputNameField.vue';
import PageLayout from 'src/shared/components/PageLayout.vue';
import ProjectSection from 'src/shared/components/ProjectSection.vue';
import TilesResultsSection from 'src/shared/components/TilesResultsSection.vue';
import TilesSection from './components/TilesSection.vue';
import { useCreateTiles } from './composables/useCreateTiles';

const {
  state,
  status,
  binaryText,
  outputName,
  codeGenerationType,
  useZx0Compression,
  memoryUsage,
  compressedByteCount,
  addTile,
  removeTile,
  generateCode,
} = useCreateTiles();
</script>

<template>
  <PageLayout
    translation-namespace="create-tiles"
    :status="status"
    :is-create-disabled="state.tiles.previews.length === 0"
    @create="generateCode"
  >
    <BinaryInputPanel v-model:binary-text="binaryText" translation-namespace="create-tiles" @add="addTile" />

    <ProjectSection :code-generation-type="codeGenerationType" />

    <TilesSection :previews="state.tiles.previews" @remove-tile="removeTile" />

    <TilesResultsSection
      v-if="memoryUsage.tileCount > 0"
      :memory-usage="memoryUsage"
      :is-compressed="useZx0Compression"
      :compressed-byte-count="compressedByteCount"
    />

    <template #create-fields>
      <OutputNameField v-model="outputName" translation-namespace="create-tiles" />
    </template>
  </PageLayout>
</template>
