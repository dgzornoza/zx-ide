<script setup lang="ts">
import type { CodeGenerationType } from 'externalShared/extract-graphics/extract-graphics-dtos';
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import { computed } from 'vue';
import DataRow from './DataRow.vue';

const props = defineProps<{
  codeGenerationType: CodeGenerationType;
}>();

const translate = createTranslationPrefixFn('codeGenerationInfo');

/** ZX0 compression only applies to C (z88dk) projects. */
const showCompression = computed(() => props.codeGenerationType === 'c');
</script>

<template>
  <div>
    <dl class="space-y-1 text-sm">
      <DataRow
        :label="translate('projectTypeLabel')"
        :value="codeGenerationType === 'c' ? translate('projectTypeC') : translate('projectTypeAsm')"
      />
      <DataRow v-if="showCompression" :label="translate('compressionLabel')" value="ZX0" />
    </dl>
    <p class="mt-2 text-xs text-[color:var(--ink-soft)]">
      {{ translate('projectTypeReadOnlyHint') }}
    </p>
  </div>
</template>
