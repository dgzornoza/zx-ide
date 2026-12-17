---
name: zx-ide-web-client
description: "Trigger: any change under sources/projects/web-client (Vue 3 webview pages, components, composables, code generators, VS Code bridge, i18n, Tailwind, Vitest specs, Playwright e2e specs). Architecture, conventions and workflows of the zx-ide web-client. Load together with vue-best-practices."
metadata:
  author: "dgonzalez"
  version: "1.0"
---

# zx-ide web-client

## Activation Contract

Load when reading or editing anything under `sources/projects/web-client/`, or when changing the message DTOs in `sources/projects/shared/` that the web-client exchanges with the extension. Always load the `vue-best-practices` skill (`.ai/skills/vue-best-practices/SKILL.md`) together with this one.

Code style rules live in `.ai/rules/gov-typescript-code-style.md`; this skill adds the web-client architecture and the Vue-specific conventions on top of them.

## Big picture

- **Vue 3 + TypeScript** frontend built with Vite. It produces webview pages embedded inside the VS Code extension.
- The build output (`dist/`) is copied into the extension's `media/` folder by `sources/projects/vscode-extension/scripts/sync-web-client.cjs`.
- One Vite entry per page. Each page has an HTML file at the project root and a folder under `src/` with `main.ts`, `App.vue`, `composables/` and, when needed, `components/` and `models/`:

| Page                  | Entry HTML                 | Main composable                                         |
| --------------------- | -------------------------- | ------------------------------------------------------- |
| Extract tiles         | `extract-tiles.html`       | `src/extract-tiles/composables/useExtractTiles.ts`      |
| Extract sprites       | `extract-sprites.html`     | `src/extract-sprites/composables/useExtractSprites.ts`  |
| Extract map tileset   | `extract-map-tileset.html` | `src/extract-map-tileset/composables/useExtractMapTileset.ts` |
| Create tiles          | `create-tiles.html`        | `src/create-tiles/composables/useCreateTiles.ts`        |
| Create sprites        | `create-sprites.html`      | `src/create-sprites/composables/useCreateSprites.ts`    |

## Folder layout

- `src/<page>/` — page-specific code. Never import from another page's folder; move shared code to `src/shared/` instead.
- `src/shared/components/` — components used by more than one page (`AssetsSourceSection`, `SpritesEditorSection`, `StatusBanner`, `TileGallery`, ...). The extract and create pages for tiles and sprites share one structure: `PageLayout` (header, status banner, Create button, `create-fields` slot) with the sections in this order: input, `ProjectSection` (project type and compression), editor, `TilesResultsSection` / `SpritesResultsSection` (memory, total, compressed file size). Build every section with `SectionPanel` and every label/value pair with `DataRow`; never repeat the card markup. Their texts live in the top-level namespaces `codeGenerationInfo` and `resultsSection`. `SpriteEditorItem` never writes to its `sprite` prop: it emits `update-sprite` / `update-frame` with the edited fields, `SpritesEditorSection` forwards them with the sprite index, and the page composable applies them (`updateSprite`, `updateSpriteFrame`).
- `src/shared/composables/` — shared composables: `useProjectTypeLock` (locks the code generation language to the project type; returns read-only refs plus `setCodeGenerationType` / `setUseZx0Compression`, which do nothing while locked), `useAssetsBridge` (assets list and asset bytes from the extension; `requestAssetBytes` rejects with `DomainError('errorAssetRequestTimeout', [path])` after `timeoutMilliseconds`, default 30 s, and pending requests reject with `errorAssetRequestCancelled` on unmount), `useGeneratedFilesWriter` (sends generated files and owns the status banner), `useCompressedByteCount` (ZX0 size of the current data, `undefined` while it is being measured), `useSpriteList` (sprite edits shared by the sprite pages), `useAssetRequestErrors`, `useSpriteAnimation`. ZX0 compression takes seconds for a few KB and the webview CSP forbids workers: for live sizes use `measureCompressedByteCount` (short slices, abortable), never `compress`.
- `src/domain/code-generation/` — framework-agnostic code generation (no Vue). `code-generator-strategy.ts` holds the single `CodeGeneratorStrategy<TParams>`, `GeneratedFile` and the generic `createCodeGenerator(type, { c, asm })`; `code-formatting.ts` holds the shared text helpers (`defb` formatting, `buildDataSizeComment`). One folder per asset kind (`tiles/`, `sprites/`, `map-tileset/`), each with `<kind>-code-generation.ts` (params and helpers), `c-<kind>-code-generator.ts`, `asm-<kind>-code-generator.ts` and `<kind>-code-generator-factory.ts`. The output is pinned byte for byte by `code-generator-fixtures.spec.ts` and `code-generator-architectural-invariant.spec.ts`. Files generated for the user go through these strategies; never inline generation logic in components or composables.
- `src/domain/domain-error.ts` — `DomainError(key, args)`: errors the user can fix carry the i18n key (inside the page namespace) and its arguments; `message` keeps `key:arg1:arg2` only for logs. Throw it instead of `new Error('key:arg')` and format it from `error.key` / `error.args`, never by splitting the message (`toDomainError(error, fallbackKey)` wraps anything else).
- `src/domain/graphics-configuration/` — `.cfg` files are untrusted input: `parseTilesConfiguration` and `parseSpritesConfiguration` validate the JSON against `TilesMapModel` / `SpritesMapModel` and throw `DomainError('errorMapLoadFailed')`; the page keeps its state when a file is rejected.
- `src/shared/models/` — shared view models (`tilesDefinition`, `spriteDefinition`, `statusMessage`).
- `src/helpers/` — framework-agnostic utilities (image decoding, binary builders, ZX0 compression, string and file utilities).
- `tests/` — unit tests at the mirror path of the tested file; `tests/test-utils/` holds the test builders.

## VS Code bridge

`src/bridge/vscode.ts` creates a `VscodeBridge` that wraps `acquireVsCodeApi()`. Its `postMessage` only accepts a `WebviewToExtensionMessage`. When running outside VS Code (standalone browser) `isAvailable` is `false` and `postMessage` throws.

The message contract lives in `sources/projects/shared/bridge-messages.ts` (`ExtensionToWebviewMessage`, `WebviewToExtensionMessage`); the message DTOs live in `sources/projects/shared/extract-graphics/extract-graphics-dtos.ts`. Import them through the `externalShared/*` alias. Every message carries a `messageType` discriminator. Add a new message to the DTOs and to the matching union first, never as an ad-hoc object literal, and add its handler on the extension side (`WebviewBaseCommand`) in the same change.

Receive extension messages only through `subscribeToExtensionMessage(messageType, handler)` from `src/bridge/extension-messages.ts`: it owns the single `window` `message` listener and routes each message by `messageType`. Never add a `window.addEventListener('message', ...)` of your own. Subscribe in `onMounted` and call the returned unsubscribe function in `onBeforeUnmount`.

Every page `main.ts` mounts through `mountWebviewApp(App)` (`src/bridge/mount-webview-app.ts`), never `createApp(...).mount(...)` directly: after `mount()` (all `onMounted` hooks have run) it posts `readyFromWebview`, and the extension sends `initFromExtension` and the assets list only after that message.

Send generated files only through `useGeneratedFilesWriter(tp)` (`src/shared/composables/useGeneratedFilesWriter.ts`): `writeFiles(files)` posts `writeFilesFromWebview` (or shows the page's `errorVsCodeRequired` outside VS Code), and the read-only `status` becomes success (`statusSent`) or the reported error only when `writeFilesResultFromExtension` arrives. Pages change the banner only through `setStatus` / `clearStatus` and render it with `<StatusBanner :status="status" />`.

## Vue conventions

- **Always Composition API with `<script setup lang="ts">`.** No Options API.
- Props: `defineProps<T>()`. Emits: `defineEmits<T>()` with explicit payload types.
- v-model: `defineModel<T>('name', { default: ... })`; use `required: true` when the model is mandatory.
- Avoid `ref()` of large external objects: use `shallowRef()` and `markRaw()` for library instances.
- Prefer `computed()` over `watchEffect()` for derived state.
- **Read-only state from composables:** when a composable returns reactive state that callers must not mutate, expose it with `readonly()` and provide explicit setter functions. Inside the composable, mutations go through the setter so the lock logic (for example the project-type restriction) can run.
- Composable files are named `useCamelCase.ts`; component files use PascalCase (`CodeGenerationInfo.vue`).
- In templates, use kebab-case tag names for cross-folder imports (`<binary-input-panel>`) and PascalCase when imported explicitly.
- `<template>` and `<script>` use 2-space indentation.

### Accessibility

- Form controls must have an associated `<label>` (`for=`/`id=` or wrapping the control).
- Decorative icons must have `aria-hidden="true"`.
- Interactive non-button elements (`<div role="button">`) need keyboard handlers.

## Styling

- **Tailwind CSS** utility classes are the default.
- Theme colors use CSS custom properties (`var(--button-bg)`, `var(--ink-soft)`, ...) that map to VS Code's webview theme tokens. Never hardcode colors.
- Never build Tailwind class names by string concatenation: Tailwind only generates classes it finds as complete literals in the source. Map each state to a full class name instead.

## Internationalization

- All user-facing text uses `vue-i18n`, configured in `src/i18n.ts`. Supported locales: `en`, `es`. The extension passes the editor locale via `window.__WEBVIEW_LOCALE__`.
- Use the runtime-only build of `vue-i18n` (aliased in `vite.config.ts`): the VS Code webview CSP forbids `unsafe-eval`, so messages must be plain strings with simple `{placeholder}` substitutions. The runtime build does not interpolate them by itself: `withPlaceholders` (`src/helpers/i18n-messages.ts`) turns those texts into message functions when `src/i18n.ts` creates the instance. No other message syntax (plurals, linked messages) works.
- Translation keys are namespaced by page (for example `extract-tiles.sourceLabel`). Use `createTranslationPrefixFn()` from `src/helpers/vue-utils.ts` to avoid repeating the prefix.
- Every new key is added to both `en` and `es`.

## Tests

- Vitest. Component tests use `@vue/test-utils` with the `jsdom` environment, declared with `// @vitest-environment jsdom` at the top of the spec.
- Specs live in `tests/`, at the mirror path of the file they test, with the same name plus `.spec.ts` (`.ai/rules/gov-testing.md`). They import the code under test through the `src/...` alias.
- Strict TDD: write the failing spec first.
- End-to-end: every change to a page, or to the shared code and bridge messages it uses, adds or updates its Playwright spec in `e2e/<page>.spec.ts` (`.ai/rules/gov-testing.md`; load `.ai/skills/zx-ide-playwright-e2e/SKILL.md`). Elements a spec needs and that have no accessible name get a `data-test` hook (kebab-case) or an `aria-label`.

## Workflows

Run every command from `sources/projects/web-client/`:

- Dev server: `pnpm dev` (Vite, standalone browser mode).
- Build: `pnpm build` (production Vite build to `dist/`).
- Watch: `pnpm watch`.
- Type-check: `pnpm typecheck` (`vue-tsc --noEmit`, then `tsc -p e2e/tsconfig.json`).
- Unit tests: `pnpm test:unit` (`vitest run`), `pnpm test:unit:watch`.
- End-to-end tests: `pnpm test` (Playwright against the production build served by `vite preview`), `pnpm test:ui`; `pnpm test:docker` and `pnpm test:update-screenshots` run them in the Playwright Linux image (screenshot baselines are Linux only). `pnpm dev` shows i18n keys instead of texts (runtime-only `vue-i18n`): do not use it to check texts.
- Type-check also covers the end-to-end specs (`tsc -p e2e/tsconfig.json`).
- Lint: `pnpm lint` (ESLint with `eslint-plugin-vue`). Format: `pnpm format` / `pnpm format:check` (Prettier).
- Config: `tsconfig.json` extends `sources/tsconfig.base.json` and `eslint.config.mjs` calls `defineProjectConfig` from `sources/eslint.config.base.mjs`; add only project-specific options there. Tooling shared by every project (TypeScript, ESLint, Prettier, Vitest, Vite, webpack) is a devDependency of `sources/package.json`; this project's `package.json` declares only its own. `pnpm test:unit` from `sources/` runs these unit tests together with the other projects (`vitest.workspace.mjs`).
