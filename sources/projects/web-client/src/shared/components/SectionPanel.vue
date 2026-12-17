<script setup lang="ts">
import { useId } from 'vue';

defineProps<{
  /** Translated heading; it also names the section for assistive technology. */
  title: string;
  /** Translated help text under the heading. */
  hint?: string;
}>();

const titleId = useId();
</script>

<template>
  <section class="w-full border border-[color:var(--border)] bg-[color:var(--card)] p-4" :aria-labelledby="titleId">
    <h2 :id="titleId" class="text-sm font-semibold text-[color:var(--ink-soft)]">
      {{ title }}
    </h2>
    <p v-if="hint" class="mt-2 text-xs text-[color:var(--ink-soft)]">
      {{ hint }}
    </p>
    <slot />
  </section>
</template>
