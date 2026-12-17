import { basenameFromPath } from 'src/helpers/file-utils';
import { imageBytesToFile } from 'src/helpers/image-utils';
import { createTranslationPrefixFn } from 'src/helpers/vue-utils';
import { buildSpritesData, calculateSpritesMemoryUsage } from 'src/domain/code-generation/sprites/sprites-code-generation';
import { createSpritesCodeGenerator } from 'src/domain/code-generation/sprites/sprites-code-generator-factory';
import { parseSpritesConfiguration } from 'src/domain/graphics-configuration/sprites-configuration';
import { useAssetRequestErrors } from 'src/shared/composables/useAssetRequestErrors';
import { useCompressedByteCount } from 'src/shared/composables/useCompressedByteCount';
import { useProjectTypeLock } from 'src/shared/composables/useProjectTypeLock';
import { useGeneratedFilesWriter } from 'src/shared/composables/useGeneratedFilesWriter';
import { useSpriteList } from 'src/shared/composables/useSpriteList';
import { SpriteDefinition, SpriteFlags } from 'src/shared/models/spriteDefinition';
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { convertZxpFileToImageFile, extractSpritesFromFile } from 'src/helpers/image-utils';

/**
 * Composable that manages the full state and business logic for the
 * extract-sprites page.
 */
export function useExtractSprites() {
  /** Namespaced translation helper for the extract-sprites scope. */
  const translate = createTranslationPrefixFn('extract-sprites');

  const state = reactive({
    source: '',
    mapSource: '',
    sprites: [] as SpriteDefinition[],
  });

  /** The last source File chosen by the user (PNG or converted-from-ZXP PNG), kept for sprite frame preview extraction. */
  const currentImageFile = ref<File | undefined>(undefined);

  const { status, setStatus, writeFiles } = useGeneratedFilesWriter(translate);
  const { codeGenerationType, isCodeGenerationTypeReadOnly, useZx0Compression, isZx0CompressionReadOnly } = useProjectTypeLock();
  const { showAssetRequestError } = useAssetRequestErrors(translate, setStatus);
  const { updateSprite, updateSpriteFrame, removeSpriteFrame } = useSpriteList(state.sprites);
  const spriteFlags = ref<number>(SpriteFlags.None);

  // ─── Load map ──────────────────────────────────────────────────────────────

  /**
   * Parses a `.cfg` file and restores sprite configuration from it.
   */
  const setMapFile = async (file: File): Promise<void> => {
    try {
      const mapData = parseSpritesConfiguration(await file.text());

      // Restore sprites — inject fresh runtime _id for each
      state.sprites.splice(
        0,
        state.sprites.length,
        ...mapData.sprites.map((sprite) => ({
          ...sprite,
          _id: crypto.randomUUID(),
        }))
      );
      spriteFlags.value = mapData.spriteFlags ?? SpriteFlags.None;
    } catch {
      setStatus('error', translate('errorMapLoadFailed'));
    }
  };

  // ─── Source file ───────────────────────────────────────────────────────────

  /**
   * Stores the selected source file for use in sprite frame previews.
   * `.zxp` files are converted to an in-memory PNG before storing so that
   * the rest of the pipeline (previews, bitmask extraction) works unchanged.
   */
  const setSourceImage = async (path: string, bytes: Uint8Array): Promise<void> => {
    try {
      const basename = basenameFromPath(path);
      const zxpFile = imageBytesToFile(bytes, basename);
      if (zxpFile.type === '') {
        // ZXP: convert to an in-memory PNG via the existing helper so the
        // downstream pipeline keeps working with PNGs.
        currentImageFile.value = await convertZxpFileToImageFile(zxpFile);
      } else {
        currentImageFile.value = zxpFile;
      }

      state.source = path;
    } catch (error) {
      console.error('Source image load failed:', error);
      setStatus('error', translate('errorSourceFileLoad'));
    }
  };

  // ─── Sprite actions ────────────────────────────────────────────────────────

  /** Returns a new sprite definition initialised with default values and one empty frame. */
  const createSprite = (): SpriteDefinition => ({
    _id: crypto.randomUUID(),
    name: '',
    width: 8,
    height: 8,
    frames: [{ x: 0, y: 0 }],
  });

  /** Appends a new default sprite to the sprites list. */
  const addSprite = () => state.sprites.push(createSprite());

  /** Removes the sprite at the given index from the sprites list. */
  const removeSprite = (index: number) => state.sprites.splice(index, 1);

  /** Appends a new default frame to the sprite at the given index. */
  const addSpriteFrame = (spriteIndex: number) => {
    const sprite = state.sprites[spriteIndex];
    if (!sprite) return;
    sprite.frames.push({ x: 0, y: 0 });
  };

  // ─── Derived state ─────────────────────────────────────────────────────────

  /** Regions of the source image to cut, one per frame. */
  const frameRegions = computed(() =>
    state.sprites.map((sprite) => sprite.frames.map((frame) => ({ x: frame.x, y: frame.y, width: sprite.width, height: sprite.height })))
  );

  /** Pixels of every frame; `undefined` without an image and while they are being cut from it. */
  const spriteBitmasks = shallowRef<boolean[][][]>();

  watch([currentImageFile, frameRegions], async ([imageFile, regions], _previous, onCleanup) => {
    let isReplaced = false;
    onCleanup(() => {
      isReplaced = true;
    });

    spriteBitmasks.value = undefined;
    if (!imageFile) return;

    try {
      const bitmasks = await extractSpritesFromFile(imageFile, regions);
      if (!isReplaced) spriteBitmasks.value = bitmasks;
    } catch (error) {
      if (isReplaced) return;
      console.error('Sprite extraction failed:', error);
      setStatus('error', translate('errorSourceFileLoad'));
    }
  });

  const generatorParameters = computed(() => ({
    name: currentImageFile.value?.name.replace(/\.[^.]+$/, '') ?? '',
    sprites: state.sprites,
    spriteFlags: spriteFlags.value,
    compressed: useZx0Compression.value,
  }));

  const memoryUsage = computed(() => calculateSpritesMemoryUsage(generatorParameters.value));

  const compressedByteCount = useCompressedByteCount(() =>
    useZx0Compression.value && spriteBitmasks.value
      ? buildSpritesData({ ...generatorParameters.value, spriteBitmasks: spriteBitmasks.value })
      : undefined
  );

  // ─── Create map ────────────────────────────────────────────────────────────

  /**
   * Generates all resource files for the current sprites and posts them to
   * the VS Code extension as a `writeFilesFromWebview` request.
   */
  const extractResources = async () => {
    if (!currentImageFile.value) {
      setStatus('error', translate('errorNoSourceFile'));
      return;
    }

    const generator = createSpritesCodeGenerator(codeGenerationType.value);
    // Cut again instead of reading `spriteBitmasks`: it may still be pending after the last edit.
    const currentSpriteBitmasks = await extractSpritesFromFile(currentImageFile.value, frameRegions.value);
    writeFiles(generator.generate({ ...generatorParameters.value, spriteBitmasks: currentSpriteBitmasks }));
  };

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  onMounted(() => {
    if (!state.sprites.length) addSprite();
  });

  return {
    state,
    status,
    codeGenerationType,
    isCodeGenerationTypeReadOnly,
    useZx0Compression,
    isZx0CompressionReadOnly,
    spriteFlags,
    currentImageFile,
    memoryUsage,
    compressedByteCount,
    translate,
    setSourceImage,
    showAssetRequestError,
    setMapFile,
    addSprite,
    removeSprite,
    updateSprite,
    updateSpriteFrame,
    addSpriteFrame,
    removeSpriteFrame,
    extractResources,
  };
}
