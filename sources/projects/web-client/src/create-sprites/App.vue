<script setup lang="ts">
import BinaryInputPanel from 'src/shared/components/BinaryInputPanel.vue';
import OutputNameField from 'src/shared/components/OutputNameField.vue';
import PageLayout from 'src/shared/components/PageLayout.vue';
import ProjectSection from 'src/shared/components/ProjectSection.vue';
import SpritesEditorSection from 'src/shared/components/SpritesEditorSection.vue';
import SpritesResultsSection from 'src/shared/components/SpritesResultsSection.vue';
import { ref } from 'vue';
import { useCreateSprites } from './composables/useCreateSprites';

const {
  state,
  status,
  binaryText,
  outputName,
  codeGenerationType,
  useZx0Compression,
  spriteFlags,
  activeSpriteIndex,
  memoryUsage,
  compressedByteCount,
  addSprite,
  removeSprite,
  updateSprite,
  updateSpriteFrame,
  removeFrame,
  addSpriteFrame,
  addFrame,
  generateCode,
} = useCreateSprites();

/** Template ref to the BinaryInputPanel so we can focus its textarea when the user clicks "Add frame" on a sprite card. */
const binaryInputPanel = ref<InstanceType<typeof BinaryInputPanel> | null>(null);

function handleAddFrame(spriteIndex: number) {
  addSpriteFrame(spriteIndex);
  binaryInputPanel.value?.focusTextarea();
}
</script>

<template>
  <PageLayout
    translation-namespace="create-sprites"
    :status="status"
    :is-create-disabled="state.sprites.length === 0"
    @create="generateCode"
  >
    <!-- Each "Add" click adds a frame to the active sprite -->
    <BinaryInputPanel ref="binaryInputPanel" v-model:binary-text="binaryText" translation-namespace="create-sprites" @add="addFrame" />

    <ProjectSection :code-generation-type="codeGenerationType" />

    <SpritesEditorSection
      v-model:sprite-flags="spriteFlags"
      :sprites="state.sprites"
      :source-image="undefined"
      :show-frame-coords="false"
      :active-sprite-index="activeSpriteIndex"
      translation-namespace="create-sprites"
      @add-sprite="addSprite"
      @remove-sprite="removeSprite"
      @update-sprite="updateSprite"
      @update-frame="updateSpriteFrame"
      @add-frame="handleAddFrame"
      @remove-frame="removeFrame"
    />

    <SpritesResultsSection
      v-if="memoryUsage.frameCount > 0"
      :memory-usage="memoryUsage"
      :is-compressed="useZx0Compression"
      :compressed-byte-count="compressedByteCount"
    />

    <template #create-fields>
      <OutputNameField v-model="outputName" translation-namespace="create-sprites" />
    </template>
  </PageLayout>
</template>
