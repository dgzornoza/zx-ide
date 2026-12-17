<script setup lang="ts">
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import type { StatusMessage } from 'src/shared/models/statusMessage';
import StatusBanner from './StatusBanner.vue';

const props = defineProps<{
  /** Page namespace; it must define `title`, `subtitle` and `create`. */
  translationNamespace: string;
  status: Readonly<StatusMessage> | undefined;
  isCreateDisabled: boolean;
}>();

const emit = defineEmits<{
  create: [];
}>();

const translate = createTranslationPrefixFn(props.translationNamespace);
</script>

<template>
  <div class="min-h-screen px-6 py-8">
    <header class="w-full">
      <div class="text-2xl font-semibold">
        {{ translate('title') }}
      </div>
      <p class="mt-2 max-w-2xl text-sm text-[color:var(--ink-soft)]">
        {{ translate('subtitle') }}
      </p>
    </header>

    <main class="mt-6 flex w-full flex-col gap-4">
      <slot />
    </main>

    <footer class="mt-6 w-full">
      <div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <StatusBanner :status="status" />
        <div class="ml-auto flex items-center gap-3">
          <!-- Fields shown before the Create button -->
          <slot name="create-fields" />
          <button
            class="inline-flex items-center gap-2 bg-[color:var(--button-bg)] px-5 py-3 text-sm font-semibold text-[color:var(--button-ink)] hover:bg-[color:var(--button-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            :disabled="isCreateDisabled"
            @click="emit('create')"
          >
            {{ translate('create') }}
          </button>
        </div>
      </div>
    </footer>
  </div>
</template>
