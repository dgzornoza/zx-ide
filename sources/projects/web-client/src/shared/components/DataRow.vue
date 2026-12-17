<script setup lang="ts">
// `data-test` goes on the value, not on the row, so a spec can read it without its label.
defineOptions({ inheritAttrs: false });

defineProps<{
  /** Translated name of the value. */
  label: string;
  value: string | number;
}>();
</script>

<template>
  <div class="flex items-baseline gap-3">
    <dt class="w-52 shrink-0 text-xs font-semibold">{{ label }}</dt>
    <dd class="font-mono" v-bind="$attrs">{{ value }}</dd>
  </div>
</template>
