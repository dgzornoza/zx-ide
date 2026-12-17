<script setup lang="ts">
import type { CodeGenerationType } from 'externalShared/extract-graphics/extract-graphics-dtos';
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import CodeGenerationInfo from './CodeGenerationInfo.vue';
import SectionPanel from './SectionPanel.vue';

defineProps<{
  codeGenerationType: CodeGenerationType;
}>();

const translate = createTranslationPrefixFn('codeGenerationInfo');
</script>

<template>
  <SectionPanel :title="translate('sectionTitle')">
    <CodeGenerationInfo class="mt-4" :code-generation-type="codeGenerationType" />
  </SectionPanel>
</template>
