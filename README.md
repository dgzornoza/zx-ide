# Zx-Ide

```txt
███████╗██╗  ██╗     ██╗██████╗ ███████╗
╚══███╔╝╚██╗██╔╝     ██║██╔══██╗██╔════╝
  ███╔╝  ╚███╔╝█████╗██║██║  ██║█████╗  
 ███╔╝   ██╔██╗╚════╝██║██║  ██║██╔══╝  
███████╗██╔╝ ██╗     ██║██████╔╝███████╗
╚══════╝╚═╝  ╚═╝     ╚═╝╚═════╝ ╚══════╝
```

Extension for development on retro computers with vscode.

## Features

Currently the following types of projects are allowed:

### Zx Spectrum

- sjasmplus, pasmo (asm)
- z88dk (c/asm)

## Requirements

- VsCode [https://code.visualstudio.com/](https://code.visualstudio.com/)
- Installed visual studio code dev-container extension:
  [https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers](vscode-remote.remote-containers)

- Docker environment
  - Windows: [https://docs.docker.com/docker-for-windows/install/](https://docs.docker.com/docker-for-windows/install/)
  - Mac: [https://docs.docker.com/docker-for-mac/install/](https://docs.docker.com/docker-for-mac/install/)
  - Linux: [https://docs.docker.com/engine/install/](https://docs.docker.com/engine/install/)

## Install

You can install in one of these ways:

- **vscode**: Go to the vscode extensions and search for `zx-ide`.
- **marketplace**: Download it from the [marketplace](https://marketplace.visualstudio.com/items?itemName=dgzornoza.zxide).
- **github**: download latest .vsix from [GitHub Releases](https://github.com/dgzornoza/zx-ide/releases) file and install it.

## Usage

Refers to [Wiki](https://github.com/dgzornoza/zx-ide/wiki) for more information.

## Workspace (Extension + CLI + Web-client)

This repository is a multi-project workspace. There are three sub-projects:

- `sources/projects/web-client` — Vue 3 + Vite frontend that runs inside the VS Code webviews.
- `sources/projects/cli` — Node CLI used by the extension to scaffold new Z80 projects.
- `sources/projects/vscode-extension` — The VS Code extension that ties everything together.

A multi-root workspace file is included so you can work with all three in a single VS Code window: [zx-ide.code-workspace](zx-ide.code-workspace). All three project folders plus `sources/projects/shared` are part of it.

### Tasks

The source code lives in `sources/`, apart from the repo files (docs, assets, AI governance, devcontainer). `sources/` is a [pnpm](https://pnpm.io) workspace (`sources/pnpm-workspace.yaml`; the pnpm version is pinned in the `packageManager` field of `sources/package.json`). Install every project once from `sources/` with `pnpm install`. Run project scripts from the project directory (`pnpm <script>`) or from `sources/` with `pnpm --filter <package> <script>` (`zx-ide-web-client`, `zx-ide-cli`, `zxide`).

The tooling is shared from `sources/`:

- `sources/package.json` holds the devDependencies every project uses (TypeScript, ESLint, Prettier, Vitest, Vite, webpack). Each project `package.json` keeps only its runtime dependencies and its own tooling.
- `sources/tsconfig.base.json` holds the common compiler options; each project `tsconfig.json` extends it.
- `sources/eslint.config.base.mjs` holds the common lint rules; each project `eslint.config.mjs` calls its `defineProjectConfig`.
- `sources/vitest.workspace.mjs` lists the projects whose unit tests `pnpm test:unit` runs from `sources/`.
- `sources/.prettierrc.json` is the Prettier config of every project.

Workspace scripts, run from `sources/`:

- `pnpm build` — builds the web client, then the CLI, then compiles the extension (`build:web`, `build:cli` and `compile:extension` run one step).
- `pnpm package` — production bundle of the extension for the marketplace.
- `pnpm watch` — runs the three `watch` scripts (web client, CLI and extension) in parallel, in one terminal. Each watch can still run on its own, as described below.
- `pnpm test:unit` / `pnpm test:unit:watch` — unit tests (Vitest) of every project. `pnpm test` runs the end-to-end tests of every project; `pnpm test:extension-host` runs only the extension host tests.
- `pnpm typecheck`, `pnpm lint`, `pnpm format`, `pnpm format:check` — run in every project.

#### Web client (`sources/projects/web-client`)

- Build (one-shot): `pnpm --filter zx-ide-web-client build`
- Watch: `pnpm --filter zx-ide-web-client watch` — rebuilds `sources/projects/web-client/dist/` on every save.
- Dev server: `pnpm --filter zx-ide-web-client dev` — starts Vite's dev server with HMR; useful for browser-only work, not consumed by the extension.
- Type check: `pnpm --filter zx-ide-web-client typecheck`
- Unit tests: `pnpm --filter zx-ide-web-client test:unit:watch` (Vitest)

#### CLI (`sources/projects/cli`)

- Build (production): `pnpm --filter zx-ide-cli build`
- Watch: `pnpm --filter zx-ide-cli watch` — rebuilds `sources/projects/cli/dist/zx-ide-cli.js` on every save (dev webpack config, with source maps).
- Start (debug): `pnpm --filter zx-ide-cli start` — webpack dev build + `node --inspect=9229 dist/zx-ide-cli.js` for debugging.
- Lint: `pnpm --filter zx-ide-cli lint`

#### Extension (`sources/projects/vscode-extension`)

- Compile (one-shot): `pnpm --filter zxide compile`
- Watch: `pnpm --filter zxide watch` — runs `build-webview` + `build-cli` (both one-shot) and then `webpack --watch` on `src/`.
- Package (publish): `pnpm --filter zxide package` — production bundle for the marketplace; `pnpm --filter zxide package:vsix` also builds the `.vsix` (version `0.0.0`: the pipeline writes the real one, see [doc/RELEASING.md](doc/RELEASING.md)).
- Unit tests: `pnpm --filter zxide test:unit`; extension host tests: `pnpm --filter zxide test`

### How the three watches compose

The three `pnpm watch` scripts are designed to run in parallel and stay isolated — each watches its own source tree and writes to its own `dist/`. The bridge between them is `CopyWebpackPlugin` in the extension's webpack config:

| Watch | Writes to | Extension picks it up via |
|---|---|---|
| `web-client` | `sources/projects/web-client/dist/` | `CopyWebpackPlugin` pattern `{ from: '../web-client/dist', to: '../media' }` → copies into `sources/projects/vscode-extension/media/` |
| `cli` | `sources/projects/cli/dist/` | `CopyWebpackPlugin` pattern `{ from: '../cli/dist' }` → copies into `sources/projects/vscode-extension/dist/` |
| `vscode-extension` | `sources/projects/vscode-extension/dist/` (extension.js bundle) | direct webpack output |

In practice: run `pnpm watch` from `sources/` to start the three watches in one terminal, or open three terminals, one per project, and run `pnpm watch` in each. Edits to `web-client/src/` or `cli/src/` propagate to the extension bundle automatically, edits to `extension/src/` only rebuild the extension itself. Reload the webview inside VS Code (or run `Developer: Reload Window`) to see webview-only changes.

You don't have to run all three at once — only run the watch scripts for the projects you're actively editing (`pnpm --filter <package> watch` from `sources/`, or `pnpm watch` in the project folder). The extension's `pnpm watch` does a one-shot build of `web-client` and `cli` at startup, so it works standalone too.

### Debug

- Run Extension: use the "Run Extension" launch configuration; it starts an Extension Host using the built `vscode-extension` output.
- Debug CLI: use the "Debug CLI" launch configuration; it builds `cli` and runs `dist/zx-ide-cli.js` with source maps.

#### Debugging a project that uses a devcontainer

If the target project you are debugging uses its own devcontainer, you must run this `zx-ide` repository inside a devcontainer too. The VS Code extension runs in a Node version tied to your VS Code, and the extension's webview code, CLI bundle, and terminal commands all need to talk to the target project's filesystem through a consistent path and event surface. Running one side on the host and the other inside a container produces path mismatches, broken installs, and filesystem watchers that never fire.

In practice:

1. Open `zx-ide` in its own devcontainer (this repo already includes `.devcontainer/`).
2. Add a `mounts` entry to `.devcontainer/devcontainer.json` pointing at the target project directory on the host. Each entry uses the Docker bind syntax with `source` (host), `target` (inside the container) and `type=bind`:

   ```json
   {
     "name": "zx-ide extension",
     "image": "dgzornoza/zxide-dev:latest",
     "containerUser": "vscode",
     "runArgs": [
       "--name=${localWorkspaceFolderBasename}"
     ],
     "mounts": [
       "source=<HOST_PATH_TO_TARGET_PROJECT>,target=/workspaces/debug-app,type=bind"
     ]
   }
   ```

   The example above mounts the target project from the host (replace `<HOST_PATH_TO_TARGET_PROJECT>` with an absolute path like `D:\\path\\to\\your\\project`) into `/workspaces/debug-app` inside the devcontainer. The container path (`target`) is what you open from VS Code's "Run Extension" host window in step 3.

   **Important**: the devcontainer will fail to start if the `source` path does not exist on the host — Docker rejects bind mounts whose source directory is missing. Make sure the target project directory exists before reopening the devcontainer, or temporarily remove the `mounts` entry if you don't need it for a session.

3. In the Extension Host window that `Run Extension` opens, open the target project folder using the mounted path (e.g. `/workspaces/debug-app`). The extension then operates against the devcontainerized project — paths, terminals, and file watchers all line up.

For the same reason, when running from a Windows host, do **not** mount the devcontainerized project with a different drive letter than where `zx-ide` lives — keep the bind mount paths consistent so the extension can resolve both sides.

## Testing

A change is verified with the linter, the formatter, the type-check and the unit tests; a change to a web-client page (or to the code and bridge messages it uses) also runs the web-client end-to-end tests, and a change to the extension host code runs the extension host tests. Run every command from `sources/`:

```bash
pnpm lint            # ESLint in every project
pnpm format:check    # Prettier (pnpm format rewrites the files)
pnpm typecheck       # tsc / vue-tsc in every project, including the tests
pnpm test:unit       # unit tests of every project (Vitest)
pnpm test            # end-to-end tests: web-client (Playwright) and extension host (VS Code)
```

Each script also runs per project, from the project folder or with `pnpm --filter <package> <script>` (`zx-ide-cli`, `zxide`, `zx-ide-web-client`). The pipeline (`.github/workflows/pipeline.yml`) runs the lint, format, type-check and unit tests on every push to `main` and every pull request; the web-client end-to-end tests run only for a version tag or a manual run with **run-e2e-tests**, and the extension host tests do not run there. Versioning and releases: [doc/RELEASING.md](doc/RELEASING.md).

### Unit tests (`tests/`)

Unit tests live in each project's `tests/` folder, never in `src/`, at the **mirror path** of the file they test: replace `src/` with `tests/` and add `.spec.ts`. The test path tells which file it tests:

```text
sources/projects/web-client/src/shared/composables/useProjectTypeLock.ts
sources/projects/web-client/tests/shared/composables/useProjectTypeLock.spec.ts
```

They run with Vitest (`pnpm test:unit`; `pnpm test:unit:watch` in watch mode from `sources/` or `web-client`). In the web-client they cover the bit-packing primitives, code-generator strategies, validation paths, components and composables, and the architectural invariant between plain `.asm` and compressed `.bin` outputs; in the extension, the pure domain modules; in the CLI, the command line, the generator and the template version.

### Web client end-to-end tests (Playwright)

Each webview page (`extract-tiles`, `extract-sprites`, `extract-map-tileset`, `create-tiles`, `create-sprites`) has a Playwright spec in `sources/projects/web-client/e2e/<page>.spec.ts`. The spec opens the production build of the page in Chromium with a fake VS Code bridge (`e2e/support/webview-page.ts`): it drives the page through its roles, labels, texts and `data-test` hooks, checks the messages the page posts to the extension and answers them as the extension does. Every change to a page adds or updates its spec in the same change.

```bash
cd sources/projects/web-client
pnpm exec playwright install chromium   # once per machine: downloads the Playwright browser
pnpm test                               # every spec; builds the web-client and serves it on port 5173
pnpm test create-tiles                  # only the specs whose path contains "create-tiles" (no `--`: pnpm would drop the filter)
pnpm test:ui                            # Playwright UI mode: run, debug and inspect the tests one by one
pnpm test:docker                        # every spec inside the Playwright Linux image (Docker), comparing the screenshots
pnpm test:update-screenshots            # the same, writing the missing or changed screenshot baselines
pnpm exec playwright show-report        # opens the HTML report of the last run
```

The specs pass ESLint with the recommended rules of `eslint-plugin-playwright` and the type-check with `e2e/tsconfig.json`.

#### Screenshots

The screenshot assertions (`toHaveScreenshot`) capture only the rendered graphics: the map canvas, the tile gallery and the frame and bitmap previews. Rendering differs between operating systems, so the baselines are **Linux only** (`e2e/__screenshots__/<spec>/<name>-chromium-linux.png`) and are created and compared in the official Playwright image, the same one the pipeline uses:

- On Windows and macOS, `pnpm test` skips the screenshot assertions. Run `pnpm test:docker` (needs Docker) before finishing a change that touches one.
- Regenerate a baseline with `pnpm test:update-screenshots` only after checking that the difference is the expected one, and look at the new PNG before committing it.
- The Docker runs mount `sources/` and install their own Linux dependencies; the host `node_modules` are never touched.

#### When a test fails

- The HTML report (`playwright-report/`) opens by itself after a run with failures. Each failed test shows the error, the screenshot at the moment of the failure, the video and the trace (DOM, network and console step by step).
- The evidence of each failure stays in `test-results/<test>/` (`test-failed-1.png`, `video.webm`, `trace.zip`). Open a trace with `pnpm exec playwright show-trace test-results/<test>/trace.zip`.
- If a screenshot comparison fails, the report shows the expected, the actual and the difference. In the pipeline, the report is uploaded as the `playwright-report` artifact.
- `test-results/` and `playwright-report/` are ignored by git and overwritten on every run.

#### Playwright agents (Claude Code)

The `playwright-test` MCP server (`.mcp.json` at the repository root) and its agents (`.claude/agents/`: planner, generator and healer) help plan, generate and fix specs; they start from the seed `e2e/seed.spec.ts`. The agents and the `.claude/skills/playwright-cli/` skill are generated: manual changes go in `.ai/skills/zx-ide-playwright-e2e/SKILL.md`.

### VS Code extension host tests (Mocha)

The extension host tests live in `sources/projects/vscode-extension/tests/extension-host/`. `pnpm --filter zxide test` compiles them, boots a VS Code Extension Host and runs them; they need a desktop session, so the pipeline does not run them.

## License

This project is licensed under the **GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)**. This means you can use, copy, modify, and distribute this code under the terms of the AGPL-3.0. For more details, see the [LICENSE](./LICENSE) file or visit the [GNU AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) page.

For information about third-party toolchains included in the development container, see the [NOTICE.md](./NOTICE.md) file.

## Contributing

Contributions are welcome! Please read our [Contributing Guidelines](./CONTRIBUTING.md) and [Contributor License Agreement (CLA)](./CLA.md) before submitting any contributions.

## Contact

Any questions or suggestions, please contact me at [dgzornoza@dgzornoza.com](mailto:dgzornoza@dgzornoza.com).
