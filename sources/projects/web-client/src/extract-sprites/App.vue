<script setup lang="ts">
import AssetsSourceSection from 'src/shared/components/AssetsSourceSection.vue';
import PageLayout from 'src/shared/components/PageLayout.vue';
import ProjectSection from 'src/shared/components/ProjectSection.vue';
import SpritesEditorSection from 'src/shared/components/SpritesEditorSection.vue';
import SpritesResultsSection from 'src/shared/components/SpritesResultsSection.vue';
import { useAssetsBridge } from 'src/shared/composables/useAssetsBridge';
import { useExtractSprites } from './composables/useExtractSprites';

const {
  state,
  status,
  codeGenerationType,
  useZx0Compression,
  spriteFlags,
  currentImageFile,
  memoryUsage,
  compressedByteCount,
  setSourceImage,
  showAssetRequestError,
  addSprite,
  removeSprite,
  updateSprite,
  updateSpriteFrame,
  addSpriteFrame,
  removeSpriteFrame,
  extractResources,
} = useExtractSprites();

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
    translation-namespace="extract-sprites"
    :status="status"
    :is-create-disabled="!state.source || missing"
    @create="extractResources"
  >
    <AssetsSourceSection
      v-model="state.source"
      :assets="assets"
      :missing="missing"
      translation-namespace="extract-sprites"
      @image-changed="onImageChanged"
    />

    <ProjectSection :code-generation-type="codeGenerationType" />

    <SpritesEditorSection
      v-model:sprite-flags="spriteFlags"
      :sprites="state.sprites"
      :source-image="currentImageFile"
      translation-namespace="extract-sprites"
      @add-sprite="addSprite"
      @remove-sprite="removeSprite"
      @update-sprite="updateSprite"
      @update-frame="updateSpriteFrame"
      @add-frame="addSpriteFrame"
      @remove-frame="removeSpriteFrame"
    />

    <SpritesResultsSection
      v-if="state.source && memoryUsage.frameCount > 0"
      :memory-usage="memoryUsage"
      :is-compressed="useZx0Compression"
      :compressed-byte-count="compressedByteCount"
    />
  </PageLayout>
</template>
