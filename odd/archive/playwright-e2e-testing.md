# Playwright end-to-end testing and mirror-path unit tests

Objective: adopt the testing conventions of `D:\Personal\DgZornoza.Angular.Core` (unit tests in `tests/` at the mirror path of the tested file, Playwright end-to-end specs, the same gates and README testing section), adapted to zx-ide.
Branch: `feat/playwright-e2e-testing` (from `main`). Delivery: `ask-on-risk`. Test runners: Vitest (unit), Mocha in the VS Code extension host, Playwright (web-client end-to-end).
Status: archived on 2026-12-12.

## Specs

- **S1 — Unit tests in mirror paths.** "los tests unitarios que tienen que estar en espejo (estos los refactorizaremos primero) en lugar de estar como estan mezclados con el codigo". Applies to `cli`, `vscode-extension` and `web-client`: `src/<path>/<file>.ts` → `tests/<path>/<file>.spec.ts`; specs that cover a whole module go in the mirror folder of that module; `web-client/src/test-utils/` moves to `tests/test-utils/`. Acceptance: no `*.spec.ts` left under `src/`; the same 40 files and 324 tests pass (baseline 2026-12-12); lint and typecheck cover `tests/`.
- **S2 — Extension host tests out of `src/`.** User choice: "Mover a tests/ (Recommended)" — `vscode-extension/src/test/` moves to `vscode-extension/tests/extension-host/`, with `runTest`, `tsconfig.test.json` and the `test` script adjusted. Acceptance: `src/` holds only production code; typecheck and lint pass; the extension host run keeps its tests.
- **S3 — Script names as in the reference.** User choice: "Igual que referencia (Recommended)" — "`test:unit` = Vitest en todos los proyectos y en sources/; `test` = e2e (Playwright en web-client, extension host en vscode-extension). cli solo tiene `test:unit`." Acceptance: scripts, docs and skills use the new names.
- **S4 — Playwright end-to-end tests of the web-client.** "hay alguna forma de probar la web con tests de playwright?" and "quiero que se prueben las mismas cosas, linter, typechecks, test unitarios y tests e2e de la misma forma si es posible". One spec per webview page (`web-client/e2e/<page>.spec.ts`) against the Vite-served page, with a fake `acquireVsCodeApi` bridge; locators by role, label, text or `data-testid`; `eslint-plugin-playwright` recommended rules; the specs are type-checked.
- **S5 — Canvas screenshots with Linux baselines.** User choice: "Sí, Linux (Recommended)" — "Solo el canvas; script `test:update-screenshots` que corre en Docker; en Windows `ignoreSnapshots`."
- **S6 — Playwright agents.** User choice: "Incluir (Recommended)" — "Mismo setup que la referencia, con seed spec y rutas ajustadas a `sources/projects/web-client/e2e/`." (`.mcp.json` server `playwright-test`, planner/generator/healer agents, `playwright-cli` skill.)
- **S7 — Linux pipeline.** User choice: "Sí, incluirlo" — "Workflow en ubuntu con la imagen de Playwright; se comprueban también las capturas." It runs lint, format:check, typecheck, test:unit and the Playwright end-to-end tests.
- **S8 — Governance and README.** "mira sus archivos de gobernanza y aplica los relacionados con los tests" and "habra que actualizar la seccion del readme donde esta el testing". Acceptance: a testing rule under `.ai/rules/`, an end-to-end skill, `gov-typescript-code-style` (test location), project skills, `AGENTS.md` and the README testing section describe the new layout and commands.

Decisions (L3): artifacts stay in English (`gov-typescript-code-style` wins over the reference's Spanish); zx-ide has no pipeline today, so the reference's tag/`runE2eTests` gating does not apply as is.

## Tasks

| ID | Specs | Route | Status | Evidence |
| -- | ----- | ----- | ------ | -------- |
| T1 | S1 | inline | done, `8e61eb4` | 41 files moved (40 specs + builders); `pnpm test:unit` 40 files / 324 tests; lint, format:check, typecheck pass |
| T2 | S2 | inline | done, `8e61eb4` | `pnpm --filter zxide test`: 15 passing from `out/tests/extension-host/` |
| T3 | S3 | inline | done, `8e61eb4` + `e91f7f7` | scripts renamed; docs and skills updated |
| T4 | S4, S5 | inline | done, `e91f7f7` | `playwright.config.ts`, `e2e/support/`, e2e tsconfig, ESLint plugin (37 rules on `e2e/` only), Docker runner |
| T5 | S4, S5 | inline | done, `e91f7f7` | 5 page specs + seed: Windows `pnpm test` 20 passed; `pnpm test:docker` 20 passed with 6 Linux baselines (checked visually) |
| T6 | S6 | inline | done, `e91f7f7` | `.mcp.json`, generated agents (`init-agents --loop=claude`, Playwright 1.66.0), `playwright-cli` 0.1.22 skill; MCP server starts |
| T7 | S7 | inline | done, `42b2532` + `86ec947` | `.github/workflows/checks.yml`; steps replayed in the Playwright image with CI=true: lint 0, format 0, typecheck 0, 324 unit, 20 e2e. Risk: item 5 (CI, dependencies) → independent verifier |
| T8 | S8 | inline | done, `d4c49a4` | `gov-testing.md`, `zx-ide-playwright-e2e` skill, code-style rule, project skills, `AGENTS.md`, README Testing |

- T1: move the Vitest specs and `test-utils` to `tests/`, rewrite their imports, update Vitest `include`, tsconfig `include`, skills.
- T2: move `src/test/` to `tests/extension-host/`, update `tsconfig.test.json`, `runTest`, `extension.test.ts` paths, `package.json`.
- T3: rename scripts (`test:unit`, `test`) per project and in `sources/package.json`.
- T4: Playwright setup in web-client (dependency, `playwright.config.ts`, `e2e/support/`, e2e tsconfig, ESLint plugin, `.gitignore`, Docker screenshot script).
- T5: one spec per page with `data-testid` hooks and canvas screenshots.
- T6: `.mcp.json`, generated agents and `playwright-cli` skill, seed spec.
- T7: GitHub Actions workflow on ubuntu. Risk: item 5 (CI).
- T8: testing rule, e2e skill, code-style rule, project skills, `AGENTS.md`, README testing section, `doc/Development.md`.

Route evidence: no Writer trigger (the units depend on each other: T3–T7 need T1's layout and T4's setup); all tasks inline.

## Log

- L1 (2026-12-12, user): "hay alguna forma de probar la web con tests de playwright?"
- L2 (2026-12-12, user): "vale, pero vamos a seguir las mismas convenciones que en el proyecto "D:\Personal\DgZornoza.Angular.Core", mira sus archivos de gobernanza y aplica los relacionados con los tests, incluidos los tests unitarios que tienen que estar en espejo (estos los refactorizaremos primero) en lugar de estar como estan mezclados con el codigo. Tambien habra que actualizar la seccion del readme donde esta el testing, quiero que se prueben las mismas cosas, linter, typechecks, test unitarios y tests e2e de la misma forma si es posible. Si hay algun problema o conflicto indicamelo y lo vemos"
- L3 (2026-12-12, user answers): scripts "Igual que referencia (Recommended)"; extension host tests "Mover a tests/ (Recommended)"; Playwright agents "Incluir (Recommended)"; screenshots "el pipeline correra en linux, no se si sirven de algo o no, indicame si merece la pena, aunque preferiria hacerlo en linux en el pipeline", then "Sí, Linux (Recommended)"; pipeline "Sí, incluirlo"; branch "Sí, crear rama". Conflicts stated and accepted without objection: English artifacts, mirror layout in the three projects, e2e over the Vite-served pages with a fake bridge, no existing CI.
- L4: baseline before T1: `pnpm test` from `sources/` → 40 files, 324 tests passed.
- L5: findings during T4/T5. (a) `pnpm dev` renders i18n keys instead of texts (runtime-only `vue-i18n` alias, pre-existing): e2e runs against `vite build` + `vite preview`. (b) The repo's test hook is `data-test`, not `data-testid`: `testIdAttribute: 'data-test'`. (c) Only extract-map-tileset renders a `<canvas>`; the other pages show `<img>` previews drawn from a canvas, so screenshots target those images (S5 "Solo el canvas" read as "only rendered graphics"). (d) `@types/node` 18.x lacks `import.meta.dirname`: fixtures resolved with `import.meta.url`. (e) The Playwright 1.66 image ships Node 26 without corepack: the Docker runner installs the pinned pnpm with npm inside the container. (f) `ignoreSnapshots` skips the whole assertion, locator included, so screenshot locators are only checked by `pnpm test:docker`.
- L6: hooks added to templates: `data-test` `tiles-count`, `total-tiles`, `tile-gallery`, `map-preview`, `binary-input-panel`; `aria-label` on the TileGallery action button (same text as its `title`).
- L8: independent verifier (T7, Risk item 5): no blocker. Verified: pnpm/action-setup `package_json_file`, lockfile resolves `@playwright/test` 1.66.0 = image tag, artifact paths, HTML reporter does not block without a TTY, `run-in-docker.mjs` quoting, exit codes and volumes, no secrets (`permissions: contents: read`). Unverifiable without a real runner: uid 1001 in the container, HOME, `/ms-playwright` permissions. Minor items applied: install hint when `node_modules` is missing; root-owned files on Linux hosts documented in the e2e skill.
- L7: extension host tests are not in the pipeline (they need a desktop session; S7 lists lint, format:check, typecheck, test:unit and the Playwright e2e).
- L9: commit `8e61eb4` (T1, T2) with user consent. Review assessment of HEAD~1..HEAD (committed only, untracked excluded): medium, `under_budget`, not auto-reviewed; boundary stays pending.
- L10: commit `e91f7f7` (T3 scripts, T4-T6): assessed medium, `under_budget`. Commit `42b2532` (T7): assessed with `--escalate-item 5` → high; user granted native review (lenses risk, resilience), approved and acknowledged (lineage `review-cf548fdb879827ef`). Non-blocking findings, later work: R1-001 actions and image pinned by tag, not SHA/digest; R1-002 `persist-credentials: false` on checkout; R4-001 `cancel-in-progress` also cancels pushes to `main`; R4-002 no guard that the image tag matches `@playwright/test`.
- L11: user chose all four review findings (R4-001, R1-002, R4-002, R1-001) for a separate `ci: harden the checks workflow` commit. Pins resolve what `@v4` pointed to: checkout `11d5960` (v4.4.0), pnpm/action-setup `b906aff` (v4.3.0), upload-artifact `ea165f8` (v4.6.2); image digest `sha256:34fd3848…` pulled locally and verified; guard step passes with 1.66.0 and detects a mismatch.
- L12: user granted native review of the hardening (4 lenses), approved and acknowledged (lineage `review-0fc513fe961a45c2`). Non-blocking findings fixed before commit: concurrency group per commit outside pull requests (GitHub keeps one pending run per group, so `cancel-in-progress: false` alone still dropped middle pushes); the version guard read a copied constant, replaced by a "Playwright browsers" step that checks the image ships `chromium.executablePath()` of the installed package (verified in the image: found → exit 0, empty browsers path → exit 1); maintenance comment and `gov-testing.md` list every coupled value.
- L13: hardening committed `86ec947`. Final checks on the branch: lint 0, format:check 0, typecheck 0, test:unit 0. Committed assess of `86ec947`: high, `review_due` true (new committed target; same bytes as the acknowledged workspace review `review-0fc513fe961a45c2`), not restarted, the user decides. Pending: push/PR (user), archive this document after merge (consent).
- L14 (2026-12-12, user): "archiva el odd ya, el odd se tiene que archivar cuando finaliza una tarea ya que si nos esperamos al merge luego hay que hacer otra pr para archviar y no tiene sentido. Modifica los archivos de gobernanza si indican lo contrario". `gov-odd-overrides.md` changed: archive on close, on the feature branch, in the same pull request. Feature closed: T1-T8 done, checks green; the committed re-review of `86ec947` was not restarted (same bytes as the acknowledged review `review-0fc513fe961a45c2`). Document moved to `odd/archive/`.
