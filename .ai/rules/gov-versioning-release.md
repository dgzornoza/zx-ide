---
name: gov-versioning-release
description: "Versioning and release invariants: GitVersion computes the version (GitVersion.yml, X.Y.Z tags without v), package.json files keep 0.0.0, one GitHub Actions pipeline (.github/workflows/pipeline.yml) checks every push and pull request, runs the end-to-end tests only for tags or on demand, and releases a validated tag to GitHub Releases and the VS Code Marketplace through Trusted Publishing."
applies_to:
  - "GitVersion.yml"
  - ".github/workflows/**"
  - "doc/RELEASING.md"
  - "sources/projects/vscode-extension/package.json"
  - "sources/projects/cli/package.json"
source: governance
---

# Versioning and Release Rules

- **The version is computed, never edited by hand.** `GitVersion.yml` at the repository root computes it from the tags and Conventional Commits (main-only flow, same rules as `DgZornoza.Angular.Core`). Do not change its rules without an explicit user decision; only the header comments are repo-specific.
- **`package.json` keeps `0.0.0`** in `zxide` and `zx-ide-cli`. The pipeline writes the computed version into both, only in its workspace, before packaging. Never commit a version. Code that needs the version reads it from its `package.json` (for example `ZX_ZXIDE_CLI_VERSION`), never from a hard-coded constant.
- **Tags are `X.Y.Z` without a `v`** and go on a commit of `main` or `support/*`. The historic `vX.Y.Z` tags only feed the computation. The person responsible for the release creates the tags; the pipeline never pushes to git.
- **One pipeline, `.github/workflows/pipeline.yml`:**
  - every push to `main`, `support/*` or `hotfix/*` and every pull request: lint, format:check, typecheck, test:unit and the versioned `.vsix` as a run artifact;
  - the Playwright end-to-end tests only for a tag or a manual run with the `run-e2e-tests` input;
  - a validated tag whose checks pass: `vsce publish --oidc --skip-duplicate` to the VS Code Marketplace, then the GitHub Release of the tag with the `.vsix` (Marketplace first, so a failed publication leaves no public release).
  Do not add a second pipeline, custom publish scripts or a stored Marketplace token.
- **Trusted Publishing, no PAT.** The Marketplace accepts the run's OIDC token through a policy bound to the repository and the workflow filename (`pipeline.yml`): renaming the file needs the policy updated. Only the `release` job gets `contents: write` and `id-token: write`; every other job reads only.
- **No Marketplace pre-releases:** the Marketplace accepts only `major.minor.patch`.
- **Pins:** actions by commit SHA with their version comment, the container image by digest, `GitVersion.Tool` by version and `@vscode/vsce` through the lockfile. Update a pin together with its comment.
- Scripts in the workflow read GitHub values from environment variables, never from `${{ }}` expressions inside the script.
- Procedure and one-time setup: `doc/RELEASING.md`. Test invariants of the pipeline: `.ai/rules/gov-testing.md`.
