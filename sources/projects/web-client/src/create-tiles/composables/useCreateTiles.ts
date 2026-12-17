import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import { useProjectTypeLock } from 'src/shared/composables/useProjectTypeLock';
import { useGeneratedFilesWriter } from 'src/shared/composables/useGeneratedFilesWriter';
import { createTilesCodeGenerator } from 'src/domain/code-generation/tiles/tiles-code-generator-factory';
import {
  buildTilesData,
  calculateTilesMemoryUsage,
  type TilesCodeGeneratorParameters,
} from 'src/domain/code-generation/tiles/tiles-code-generation';
import { useCompressedByteCount } from 'src/shared/composables/useCompressedByteCount';
import { computed, reactive, ref } from 'vue';

export function useCreateTiles() {
  const translate = createTranslationPrefixFn('create-tiles');

  const state = reactive({
    tiles: {
      previews: [] as string[],
      inkBitmaps: [] as boolean[][],
      tileWidth: 0,
      tileHeight: 0,
    },
  });

  const { status, setStatus, clearStatus, writeFiles } = useGeneratedFilesWriter(translate);
  const { codeGenerationType, isCodeGenerationTypeReadOnly, useZx0Compression, isZx0CompressionReadOnly } = useProjectTypeLock();
  const binaryText = ref('');
  const outputName = ref('tiles');

  const generatorParameters = computed<TilesCodeGeneratorParameters>(() => ({
    name: outputName.value.trim() || 'tiles',
    tiles: {
      ...state.tiles,
      type: 'tiles',
      count: state.tiles.previews.length,
      columns: state.tiles.previews.length,
      excluded: [],
      excludedSet: new Set<number>(),
    },
    compressed: useZx0Compression.value,
  }));

  const memoryUsage = computed(() => calculateTilesMemoryUsage(generatorParameters.value));

  const compressedByteCount = useCompressedByteCount(() =>
    useZx0Compression.value && state.tiles.previews.length > 0 ? buildTilesData(generatorParameters.value) : undefined
  );

  /** Adds a tile to the collection. The first one sets the size; a tile of another size is rejected. */
  function addTile(inkBitmap: boolean[], width: number, height: number, preview: string) {
    if (state.tiles.previews.length === 0) {
      state.tiles.tileWidth = width;
      state.tiles.tileHeight = height;
    } else if (state.tiles.tileWidth !== width || state.tiles.tileHeight !== height) {
      setStatus('error', translate('errorDimensionMismatch'));
      return;
    }
    state.tiles.previews.push(preview);
    state.tiles.inkBitmaps.push(inkBitmap);
    clearStatus();
  }

  function removeTile(index: number) {
    state.tiles.previews.splice(index, 1);
    state.tiles.inkBitmaps.splice(index, 1);
    if (state.tiles.previews.length === 0) {
      state.tiles.tileWidth = 0;
      state.tiles.tileHeight = 0;
    }
  }

  async function generateCode() {
    if (state.tiles.previews.length === 0) {
      setStatus('error', translate('errorNoTiles'));
      return;
    }

    const generator = createTilesCodeGenerator(codeGenerationType.value);
    writeFiles(generator.generate(generatorParameters.value));
  }

  return {
    state,
    status,
    binaryText,
    outputName,
    codeGenerationType,
    isCodeGenerationTypeReadOnly,
    useZx0Compression,
    isZx0CompressionReadOnly,
    memoryUsage,
    compressedByteCount,
    translate,
    addTile,
    removeTile,
    generateCode,
  };
}
