# Shared workspace tooling

Objective: move the source code to `sources/` and turn the pnpm workspace into a multi-project workspace with shared tooling at the root (dependencies, scripts, tsconfig, ESLint, Vitest), modeled on `Vinfoval.Angular.Core/Source`.
Branch: to be created with user consent (work started on `main`, uncommitted). Delivery: `ask-on-risk`. Test runner: Vitest (`pnpm test` per project) plus lint, typecheck and builds.
Status: archived on 2026-12-12; all tasks T1-T6 are done. Native review was not run (L13); the user accepted the independent verifier (L8) and the post-move checks (T6) as the proof (L14).

## Specs

- **S1 — Shared devDependencies and root scripts.** Agreed proposal points 1 and 2: "Mover las devDependencies comunes al `package.json` raíz. Cada proyecto conserva solo sus dependencias de runtime y lo específico" and "Scripts de orquestación en la raíz: `build`, `build:cli`, `build:web`, `compile:extension`, `test`, `typecheck`, `watch`", using `pnpm --filter` so the build order is explicit at the root. Acceptance: every per-project script still works; root scripts run the whole workspace.
- **S2 — Shared tsconfig base.** Agreed point 3: "Un `tsconfig.base.json` raíz que cada proyecto extiende". Acceptance: each project `tsconfig.json` extends the base and keeps only its specific options; `tsc --noEmit` and `vue-tsc` pass.
- **S3 — Shared ESLint base.** Agreed point 4: "Una config ESLint base en la raíz que cada proyecto amplía." Acceptance: `pnpm lint` passes in every project with the same rules as before.
- **S4 — Shared Vitest entry point.** Agreed point 5: "Un `vitest.workspace` raíz ... para ejecutar todos los tests con un solo comando." Acceptance: one root command runs the cli, vscode-extension and web-client unit tests (baseline: 11 + 24 + 289 tests).
- **S5 — Docs.** "Afecta a CI, al devcontainer, a `doc/Development.md` y a la tabla Build and Check de `AGENTS.md`." Acceptance: README, `AGENTS.md`, project skills and rule files describe the new commands and files.
- **S6 — Source code in `sources/`.** "lo queria como en el proyecto de ejemplo que te he pasado, en una carpeta sources y dentro los proyectos, para que el codigo fuente este separado de los otros archivos del proyecto". Acceptance: the pnpm workspace (manifest, lockfile, shared configs, Prettier config, `projects/`) lives in `sources/`; the repo root keeps docs, assets, AI governance, `.husky/`, `.devcontainer/`, `scripts/` and `odd/`; every check passes from `sources/`.

Assumption: `vscode-extension/package.json` (extension manifest) and `cli/package.json` (published to npm) keep their runtime `dependencies`; only tooling moves to the root.

## Tasks

| ID | Specs | Route | Status | Evidence |
| -- | ----- | ----- | ------ | -------- |
| T1 | S1 | inline | done | Root `package.json` holds 15 shared devDependencies + scripts; `typecheck` added to cli/extension. Lockfile: no resolved version changed. cli bundle unchanged (webpack skipped re-emit). lint/typecheck/build/package exit 0; tests 11/24/289. |
| T2 | S2 | inline | done | `tsconfig.base.json`; `tsc --showConfig` identical for cli and extension. web-client gains `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedParameters`; `tsconfig.node.json` gains `strict`; both pass `vue-tsc`. |
| T3 | S3 | inline | done | `eslint.config.base.mjs` (`defineProjectConfig`); `eslint --print-config` identical before/after for 10 sample files (rules, globals, parser, plugins). `pnpm lint` exit 0. |
| T4 | S4 | inline | done | `vitest.workspace.mjs`; root `pnpm test` 40 files / 324 tests; per-project runs stay scoped (11, 24, 289). |
| T6 | S6 | inline | done | Moved to `sources/`; pre-commit runs lint-staged in `sources/` only when `sources/` files are staged (as in the reference repo); `.gitignore`, `zx-ide.code-workspace` and docs updated. From `sources/`: install `--frozen-lockfile` 0, format:check/lint/typecheck/build/package 0, `pnpm test` 324 passed, extension host 15 passing. |
| T5 | S5 | inline | done | README, AGENTS.md (conventions + Build and Check), three project skills. No CI or devcontainer references to update. |

Route evidence: no Writer trigger (units share `package.json` files and depend on each other); work stays inline.

## Log

- **L1 (2026-12-10, user request, verbatim):** "este proyecto tiene la carpeta projects y son independientes, aunque comparten scripts npm de compilacion, me gustaria ver si puede hacerse un proyecto multiple como en '"D:\VinfoPOL\Vinfoval.Angular.Core\Source"'"
- **L2 (user, verbatim):** "lo ideal es compartirlo todo no? que ventajas ofrece sobre mantenerlo como esta?"
- **L3 (user, verbatim, answering "¿Hago la migración completa (base de tsconfig, ESLint y Vitest, dependencias y scripts en la raíz)?"):** "si"
- **L4 Baseline on `main` (146060a):** `pnpm -r run lint` 0, `pnpm format:check` 0, `typecheck` 0, `pnpm --filter zxide package` 0, `tsc --noEmit` cli/extension/extension-test 0. Unit tests: cli 5 files / 11 tests, vscode-extension 3 / 24, web-client 32 / 289.
- **L5 Risk:** item 5 (dependencies, build tooling) — independent verification due at feature end.
- **L6 Implementation (uncommitted, on `main`):** T1–T5 done inline. Final checks from root: `format:check` 0, `lint` 0, `typecheck` 0, `test` 40 files / 324 tests, `build` 0, `package` 0, `compile-tests` 0. Not run: `pnpm test:extension-host` (launches VS Code), `pnpm watch` (long-running).
- **L7 Note:** TypeScript does not merge `paths` from an extended config (a child `paths` replaces the base one), so the `externalShared` alias stays in each project tsconfig and bundler config. Independent verifier launched (risk item 5).
- **L8 Verification (independent verifier):** S1–S5 PASS, no blockers. ESLint effective config identical on 20 files; lockfile `packages:`/`snapshots:` byte-identical to HEAD; peers resolve the same versions; published artifacts (cli npm, extension `vsce --no-dependencies`) need none of the moved packages. Notes: root `pnpm watch` runs the three watches at once, as documented before, so the extension's one-off web-client build can race with `vite build --watch` on startup; root config files have no lint-staged entry (covered by `format:check`); the web-client stricter compiler options are deliberate (L7); `AGENTS.md` describes `doc/Development.md` as covering watch composition, which predates this change. Parent spot check: `pnpm test` 324 passed. Next: commits on a feature branch, with user consent.
- **L9 (user, verbatim, approving the branch + single commit proposal):** "vale, y actualiza la documentacion indicando que npm watch lanza los 3 watches, pero se pueden lanzar por separado como se indica actualmente". README now states that root `pnpm watch` starts the three watches in one terminal and that each watch can still run on its own (`pnpm --filter <package> watch` or `pnpm watch` in the project folder).
- **L10 (user, verbatim):** "ejecuta los tests de los proyectos a ver si pasan". Unit tests 11 / 24 / 289 and root 324 passed. Extension host: first run failed with "Invalid file descriptor to ICU data received" (exit code 2147483651) because the VS Code 1.150.0 download in `.vscode-test` was incomplete (no `icudtl.dat`); after removing that download, 15 passing.
- **L11 (user, verbatim):** "me has puesto en el repo principal todos los archivos del codigo fuente, no lo queria asi, lo queria como en el proyecto de ejemplo  que te he pasado, en una carpeta sources y dentro los proyectos, para que el codigo fuente este separado de los otros archivos del proyecto". Added S6/T6. The folder is lowercase `sources` (the user's word; matches `projects`, `doc`, `assets`). VS Code held `projects/cli` and `projects/vscode-extension` until `zx-ide.code-workspace` pointed to the new paths.
- **L12 (user, verbatim):** "si, entiendo que los readme estan actualizados con estas nuevas rutsa". READMEs checked; `sources/projects/cli/README.md` gained the `sources/` install and build location. Commit `1807eba` (`build: move the source code to sources/ and share workspace tooling`, 262 files, mostly renames) on `build/shared-workspace-tooling`; pre-commit hook ran lint-staged from `sources/`, tree clean.
- **L13 Native review:** assess high (item 5 escalated), review_due. User granted consent. START stopped first with `managed_assets_outdated` (fixed with `gentle-ai sync --agent claude-code`), then with `lens_context_budget_exceeded` (500 files / 45237 lines counted, renames as delete + add). No review authority created. Pending user decision: split the commit or keep the independent verifier result (L8) plus the post-move checks (T6) as the proof.
- **L14 (2026-12-12, user, verbatim, closing L13):** "aceptamos la prueba". The independent verifier result (L8) plus the post-move checks (T6) are the proof for commit `1807eba`; the native review is not retried. Feature closed and archived.
