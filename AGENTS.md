# zx-ide — AI Agent Guide

> **Index-only invariant.** `AGENTS.md` is a navigation index for every AI coding assistant (Claude Code, GitHub Copilot, Continue, Pi, others). Do **not** add governance rules to this file — they live as standalone files under `.ai/rules/` and are referenced from the tables below. The only rule this file carries is the structural invariant you are reading right now.

**Rules** are workspace-wide governance: load the matching rule whenever its `Applies to` scope matches the files you are about to touch. **Skills** are project-specific: load a skill only when its triggers match the current task — before reading or editing code in that project.

## Project Skills

| Skill                     | Triggers                                                                                         | Path                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| `zx-ide-cli`              | anything under `sources/projects/cli/` (wizard, generator builders, templates, placeholders)             | `.ai/skills/zx-ide-cli/SKILL.md`              |
| `zx-ide-vscode-extension` | anything under `sources/projects/vscode-extension/` (commands, webviews, Inversify DI, disposables, z88dk) | `.ai/skills/zx-ide-vscode-extension/SKILL.md` |
| `zx-ide-web-client`       | anything under `sources/projects/web-client/` (Vue webview pages, composables, code generators, bridge, i18n) | `.ai/skills/zx-ide-web-client/SKILL.md`  |
| `vue-best-practices`      | `.vue` files, composables, Vite + Vue — always together with `zx-ide-web-client`                 | `.ai/skills/vue-best-practices/SKILL.md`      |
| `zx-ide-playwright-e2e`   | e2e tests, Playwright, `sources/projects/web-client/e2e/`, any web-client page change (each one needs an e2e spec), screenshot baselines, Playwright agents and MCP — together with `zx-ide-web-client` | `.ai/skills/zx-ide-playwright-e2e/SKILL.md` |

Changes to the message DTOs in `sources/projects/shared/` load both `zx-ide-vscode-extension` and `zx-ide-web-client`.

## Governance Rules

| Rule                                                                                                  | Applies to                                 | Path                                     |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------- |
| TypeScript code style (English, file and identifier naming, no abbreviations, never `null`, imports, tests, comments) | `sources/projects/**/*.ts`, `.vue`, `.mjs`, `.cjs` | `.ai/rules/gov-typescript-code-style.md` |
| Testing (unit tests in `tests/` at the mirror path, extension host tests, Playwright e2e specs of the web-client pages + every page change with its spec, locators, Linux-only screenshots, script names, pipeline, verification gate) | `sources/projects/**`, `sources/package.json`, `sources/vitest.workspace.mjs`, `.github/workflows/**` | `.ai/rules/gov-testing.md` |
| Git commit review (per-command consent, diff first, Conventional Commits, one-line message, no AI attribution) | git workflow                               | `.ai/rules/gov-git-commit-review.md`     |
| Versioning and release (GitVersion, `X.Y.Z` tags without `v`, `package.json` at `0.0.0`, one pipeline, end-to-end tests only for tags, GitHub Release + Marketplace through Trusted Publishing) | `GitVersion.yml`, `.github/workflows/**`, `doc/RELEASING.md`, extension and cli `package.json` | `.ai/rules/gov-versioning-release.md` |
| ODD overrides (task-document archiving, review base per branch or commit, consent-only work-unit commits) | `odd/tasks/**`, `odd/archive/**`, git workflow, `gentle-ai review` | `.ai/rules/gov-odd-overrides.md`         |

If a skill contradicts a rule, the rule wins: fix the contradiction in the skill rather than forking the rule.

## Workspace Conventions (summary)

- Monorepo with three projects under `sources/projects/`: `cli` (webpack, Node), `vscode-extension` (webpack, Inversify) and `web-client` (Vite + Vue 3, webview pages). Message DTOs shared between the extension and the web-client live in `sources/projects/shared/`.
- Source code lives in `sources/`, a pnpm workspace (`sources/pnpm-workspace.yaml`, pnpm version pinned in `sources/package.json` `packageManager`); the repo root keeps docs, assets, AI governance (`AGENTS.md`, `.ai/`), `.husky/`, `.devcontainer/` and `odd/`. Run `pnpm install` once from `sources/`; run project scripts from the project folder (`pnpm <script>`) or from `sources/` with `pnpm --filter <package> <script>` (`zx-ide-cli`, `zxide`, `zx-ide-web-client`). Never use `npm`/`npx`: use `pnpm`/`pnpm dlx`.
- Shared tooling lives in `sources/`: common devDependencies in `sources/package.json`, compiler options in `tsconfig.base.json`, lint rules in `eslint.config.base.mjs` (`defineProjectConfig`), the Vitest project list in `vitest.workspace.mjs` and Prettier in `.prettierrc.json`. A project keeps only what is specific to it; a tool or rule that every project needs goes to `sources/`.
- Specifications and change proposals live in `openspec/` (`specs/`, `changes/`, `changes/archive/`).
- Source code, comments and developer-facing strings in English; AI governance files (`AGENTS.md`, `CLAUDE.md`, `.ai/`) in English.
- Never use `null`; no abbreviations or single-letter names — see `.ai/rules/gov-typescript-code-style.md`.
- Design or architectural decisions: propose alternatives with pros and cons and ask before applying. Local fixes: minimal change at the root cause.
- Cross-project changes (e.g. a shared DTO): document the scope in the PR and update the affected skills.
- When an emerging convention should be codified, add it to the matching project skill (project-specific) or as a rule under `.ai/rules/` (workspace-wide), and register new files in the tables above.

## Build and Check

| Project (`sources/projects/`) | Package (`--filter`)  | Build          | Check                                                   |
| ------------------ | ------------------- | -------------- | ------------------------------------------------------- |
| `cli`              | `zx-ide-cli`        | `pnpm build`   | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` |
| `vscode-extension` | `zxide`             | `pnpm compile` | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test` |
| `web-client`       | `zx-ide-web-client` | `pnpm build`   | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test` (Playwright; `pnpm test:docker` for the screenshots) |

From `sources/`, `pnpm build` builds the web client, the CLI and the extension in order, `pnpm test:unit` runs the unit tests of every project (`vitest.workspace.mjs`), `pnpm test` runs the end-to-end tests of every project, and `pnpm typecheck`, `pnpm lint` and `pnpm format:check` run in every project; `format:check` also checks `projects/shared` and the shared config files. Fix formatting with `pnpm format` (Prettier), never by hand. ESLint (flat config, `typescript-eslint`, `eslint-plugin-prettier`; plus `eslint-plugin-vue` in the web-client) shares its base rules from `eslint.config.base.mjs`, and each project adds its own; Prettier has one `sources/.prettierrc.json` that every project uses; the pre-commit hook is described in `.ai/rules/gov-git-commit-review.md`. The pipeline (`.github/workflows/pipeline.yml`) runs lint, format, type-check and unit tests on Linux for every push and pull request, and the web-client end-to-end tests only for a version tag (or on demand); a validated `X.Y.Z` tag publishes the GitHub Release and the Marketplace version. The version comes from GitVersion (`GitVersion.yml`), never from `package.json`: see `doc/RELEASING.md`.

## MCP Servers

| Server            | Purpose                                                                              | Config      |
| ----------------- | ------------------------------------------------------------------------------------ | ----------- |
| `playwright-test` | Playwright test MCP for the planner, generator and healer agents (`.claude/agents/`) | `.mcp.json` |

## References

- `.ai/rules/` — Workspace-wide governance rule files (`gov-*`).
- `.ai/skills/` — Project skills (one per project, plus `vue-best-practices`).
- `README.md` — Workspace overview.
- `doc/Development.md` — Development and debug workflow (watch composition, devcontainer).
- `doc/RELEASING.md` — Versioning (GitVersion), the pipeline and the release procedure.
- `openspec/` — Specs and change history.

## Contact

If it is unclear which instruction to follow, ask in the PR or in the associated issue before applying changes.
