---
name: zx-ide-playwright-e2e
description: "Trigger: e2e test, Playwright, page spec, any change to a web-client page or the bridge messages it uses (each one needs an e2e spec), fake VS Code bridge, screenshot baseline, test:docker, test:update-screenshots, playwright-test agents, planner, generator, healer, .mcp.json, MCP server, test plan, playwright-cli, seed. Keep the Playwright end-to-end specs of the web-client pages in step with the source code, and use the Playwright test MCP and its agents."
metadata:
  author: "dgonzalez"
  version: "1.0"
---

# zx-ide-playwright-e2e

## Activation Contract

Load this skill when:

- Writing or changing a spec in `sources/projects/web-client/e2e/`. Every change to a web-client page, to shared code it uses or to a bridge message it exchanges requires one (`.ai/rules/gov-testing.md`), so load it for any such change, together with `zx-ide-web-client`.
- The task uses the Playwright test MCP (`playwright-test`) or its agents (planner, generator, healer).

Invariants (layout, locators, screenshots, gate, pipeline) live in `.ai/rules/gov-testing.md`; commands in the README section "Testing". Read them with this skill.

Do not load it for the `playwright-cli` skill. That skill lives in `.claude/skills/playwright-cli/`, is generated, and has its own instructions.

## How the pages run

- Each page is one HTML entry of `vite.config.ts` (`extract-tiles`, `extract-sprites`, `extract-map-tileset`, `create-tiles`, `create-sprites`). `pnpm test` builds the web-client and serves it with `vite preview` on port 5173 (`playwright.config.ts`, `webServer`); a server already running on that port is reused locally.
- Use the production build, never `pnpm dev`: the dev server shows the i18n keys instead of the texts, because `vue-i18n` is aliased to its runtime-only build.
- The browser locale is `en-US`, so the pages render the English texts of `src/i18n.ts`; locate by those texts.

## Fake VS Code bridge

`e2e/support/webview-page.ts` replaces the extension:

- `openWebviewPage(page, '<page>', { projectType })` injects a fake `acquireVsCodeApi` before the page loads, opens `/<page>.html`, waits for `readyFromWebview` and, with `projectType`, answers with `initFromExtension` (`sjasmplus` forces ASM, `z88dk` forces C with ZX0).
- `waitForSentMessage(page, '<messageType>')` waits for a message the page posts to the extension and returns the newest one; `sentMessages(page)` returns them all.
- `sendToWebview(page, message)` posts an `ExtensionToWebviewMessage` the way the extension does.
- `loadWorkspaceAsset(page, path, content)` lists one asset, selects it in "Source image" and answers the `readAssetRequestFromWebview` with its bytes (extract-tiles, extract-sprites).
- Messages are typed with the DTOs of `sources/projects/shared/` (`externalShared/*`, type-only imports). A new bridge message is added there first (`zx-ide-web-client`, section "VS Code bridge").

## Test Layout

- **One spec per page:** `e2e/<page>.spec.ts`, one `test.describe('<page>')`, one test per behaviour. Do not grow one spec with tests from several pages.
- **Assert the contract with the extension:** what the page posts (`writeFilesFromWebview` file names, types and content) and how it shows the extension's answer (`writeFilesResultFromExtension` → the `role="status"` banner). Byte-exact generator output stays in the unit tests; an e2e test checks only a representative line.
- **Fixtures** live in `e2e/fixtures/` (`tiles-16x16.png`: four 8x8 tiles; `map-4x2.json` + `tiles-16x16.asm`: a Tiled map and its tileset). Read them with `readFixture` / `fixturePath` from `e2e/support/fixtures.ts`. Add a fixture only when no existing one fits.
- **Shared helpers live in `e2e/support/`.** Add a helper there when two specs need the same step; keep conditionals out of the tests.
- **Locators** follow `.ai/rules/gov-testing.md`: `getByRole`, `getByLabel`, `getByText`, `getByTestId` (`data-test`). Repeated texts ("Name", "Add frame", "Remove", "Create") need `{ exact: true }` or a scope (`getByTestId('binary-input-panel').getByRole(...)`).
- **If the element has no accessible name and no `data-test`, add one in the Vue template before writing the test** (`data-test` in kebab-case, or `aria-label` with the same translated text as its `title`). State the added hooks in the reply. Existing hooks: `missing-assets-banner`, `configuration-label`, `memory-tiles`, `memory-attributes`, `memory-sprites`, `memory-total`, `compressed-size`, `tiles-count`, `total-tiles`, `total-sprites`, `total-frames`, `tile-gallery`, `map-preview`, `binary-input-panel`.

## Screenshots

- Capture only rendered graphics: the map `<canvas>` (`map-preview`), the tile gallery, a frame or bitmap preview `<img>`. Never a whole page or a text block.
- Baselines are Linux only (`<name>-chromium-linux.png`). On Windows and macOS `ignoreSnapshots` skips the whole assertion, including its locator, so a broken screenshot locator passes locally: run `pnpm test:docker` before finishing.
- `pnpm test:update-screenshots` (Docker) writes missing or changed baselines. Open the new PNG and check it shows the expected graphics before keeping it.
- Docker runs mount `sources/` and hide the host `node_modules` behind anonymous volumes, so the host install is never touched; the pnpm store is the `zx-ide-pnpm-store` volume. The container runs as root: on a native Linux host the files it writes (`dist/`, `test-results/`, `playwright-report/`, new baselines) end up owned by root.

## Agents and MCP

- Claude Code runs from the repository root. `.mcp.json`, `.claude/agents/` and `.claude/skills/` live there.
- Approve the `playwright-test` server once with `/mcp`. It runs `sources/projects/web-client/node_modules/@playwright/test/cli.js` with `sources/projects/web-client/playwright.config.ts`, so run `pnpm install` in `sources/` first.
- The MCP server resolves paths from the repository root. Always pass full paths:
  - Plans: `sources/projects/web-client/e2e/plans/<page>.plan.md`
  - Specs: `sources/projects/web-client/e2e/<page>.spec.ts`
  - Seed: `sources/projects/web-client/e2e/seed.spec.ts`
- Never pass bare `specs/`, `tests/` or `tests/seed.spec.ts`. The generated agent templates use these bare paths, so override them in the prompt.
- Keep `playwright-cli` at the pinned version: `pnpm add --global @playwright/cli@0.1.22`. Its output goes to `.playwright-cli/` (ignored by git).

## Workflow

- The planner explores a page and writes a plan under `e2e/plans/`.
- A human reviews the plan before the generator runs.
- Run the generator with one scenario per call.
- Adapt a generated test before it is done: `openWebviewPage` and the bridge helpers, the locator rules, English test titles in prose (`'sends the generated files to the extension'`), no abbreviations (`.ai/rules/gov-typescript-code-style.md`).

## Regenerating

- `.claude/agents/` (`playwright init-agents --loop=claude`) and `.claude/skills/playwright-cli/` (`playwright-cli install --skills`) are generated. Regenerating them overwrites manual changes; `init-agents` also writes a root `.mcp.json`, a `seed.spec.ts` and a `specs/` folder: restore `.mcp.json` and delete the other two.
- Keep manual changes in this skill or in the README, not in the generated files.
