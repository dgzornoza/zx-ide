<script setup lang="ts">
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';

const props = defineProps<{
  translationNamespace: string;
}>();

const outputName = defineModel<string>({ required: true });

const translate = createTranslationPrefixFn(props.translationNamespace);
</script>

<template>
  <label for="output-name" class="text-xs font-semibold">
    {{ translate('outputNameLabel') }}
  </label>
  <input
    id="output-name"
    v-model="outputName"
    type="text"
    class="w-36 border border-[color:var(--input-border)] bg-[color:var(--input-bg)] px-3 py-2 font-mono text-sm text-[color:var(--input-ink)] focus:outline-none"
    :placeholder="translate('outputNamePlaceholder')"
  />
</template>
