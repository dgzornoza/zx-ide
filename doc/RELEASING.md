# Releasing

How a version of the `zxide` extension is computed, checked and published. The pipeline is the GitHub Actions workflow `.github/workflows/pipeline.yml` (GitHub calls pipelines _workflows_; their runs are in the **Actions** tab of the repository).

## Principles

- **The version is computed, never edited by hand.** GitVersion computes it from the tags and the commit messages (`GitVersion.yml` at the repository root). The `package.json` files of `zxide` and `zx-ide-cli` keep the placeholder `0.0.0`; the pipeline writes the computed version only into its own workspace before packaging, and no version is ever committed. The cli takes the same version as the extension.
- **Tags without a `v` prefix:** `1.5.0`, never `v1.5.0`. The historic `vX.Y.Z` tags still count for the computation, but the pipeline rejects new tags with a `v`, with another format, outside `main`/`support/*` or different from the computed version.
- **The increment comes from the commits** (Conventional Commits): `!` or `BREAKING CHANGE` bumps the major, `feat` the minor, `fix`/`perf` the patch.
- **The pipeline never pushes to git:** the person responsible for the release creates the tags.
- **Local builds** produce `0.0.0` packages. They are never published.
- **No Marketplace pre-releases:** the Marketplace accepts only `major.minor.patch` versions, so the `X.Y.Z-beta.N` builds of `main` stay as run artifacts.

## What each event does

| Event | Version | Checks | Publication |
| --- | --- | --- | --- |
| Push to `main`, `support/*` or `hotfix/*` | `X.Y.Z-beta.N` | lint, format, type-check, unit tests | none; `.vsix` as the `vsix` artifact of the run |
| Pull request | `X.Y.Z-pr<number>.N` | same as a push | none; `.vsix` artifact |
| Manual run (_Run workflow_) | the one of the chosen branch | same as a push, plus the end-to-end tests when **run-e2e-tests** is checked | none; `.vsix` artifact |
| Tag `X.Y.Z` on `main` or `support/*` | `X.Y.Z` | same as a push, plus the Playwright end-to-end tests | VS Code Marketplace, then the GitHub Release of the tag with the `.vsix` |

The Playwright end-to-end tests run only for a tag or a manual run with **run-e2e-tests**. When they fail, the run keeps the report and the evidence as the `playwright-report` artifact and publishes nothing.

## Publish a version

1. Merge the changes into `main` through a pull request.
2. Add the version's section to `sources/projects/vscode-extension/CHANGELOG.md` (the Marketplace shows it) in that pull request or a later one.
3. Optionally, run the pipeline by hand on `main` with **run-e2e-tests** to try the end-to-end tests before the tag. The run summary shows the version the tag must have (`Computed version`), without the `-beta.N` suffix.
4. Create the tag on the commit of `main` and push it:

   ```bash
   git switch main && git pull
   git tag 1.5.0
   git push origin 1.5.0
   ```

5. The tag run validates the tag, runs the checks and the end-to-end tests and, when they pass, publishes `zxide-1.5.0.vsix` to the Marketplace and creates the GitHub Release `1.5.0` with it. The Marketplace goes first, so a failed publication (for example, before the Trusted Publishing policy exists) leaves no public release.

If a step fails after the checks, re-run the failed jobs of the tag run: an existing release gets its `.vsix` replaced, and a version already in the Marketplace is skipped (`--skip-duplicate`). The `release` job reuses the `vsix` artifact of the run, which GitHub keeps 30 days; after that, re-run all the jobs of the tag run.

## Fix an older version (`support/X.Y`)

When `main` already holds a later version and an earlier line needs a fix:

1. Create `support/X.Y` from the affected tag (if it does not exist) and push it:

   ```bash
   git switch -c support/1.5 1.5.0
   git push -u origin support/1.5
   ```

2. Apply the fix on `support/1.5` (the branch is **never** merged into `main`; bring the change to `main` with a cherry-pick when it applies).
3. Create the patch tag on the branch itself (for example `1.5.1`) and push it.

The Marketplace keeps one line per extension: a patch of an older line becomes its newest version only if it is higher than the published one.

## One-time setup

### Marketplace Trusted Publishing

The pipeline publishes with `vsce publish --oidc`: GitHub issues a short-lived OpenID Connect token for the run, and the Marketplace accepts it because of a Trusted Publishing policy. No personal access token and no repository secret are needed.

1. Sign in to the [Marketplace publisher management page](https://marketplace.visualstudio.com/manage) with the account that owns the `dgzornoza` publisher.
2. Open the `dgzornoza` publisher and select **Trusted Publishing**.
3. Create a policy:
   - **Policy name:** `Release pipeline`.
   - **Repository owner:** `dgzornoza`.
   - **Repository:** `zx-ide`.
   - **Workflow:** `pipeline.yml`.
   - **Environment:** empty (the workflow uses no GitHub environment).

Renaming the workflow file breaks the policy: update both together. Reference: [Publishing extensions — Publish with GitHub Actions and Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).

### Repository settings (recommended)

- **Branch protection on `main`:** require pull requests and the `checks` job of the pipeline.
- **Tag protection:** a tag ruleset that lets only the release managers create tags.

The pipeline token only needs `contents: write` (GitHub Release) and `id-token: write` (Trusted Publishing) in the `release` job; every other job reads only.

## Package a `.vsix` locally

```bash
cd sources
pnpm --filter zxide package:vsix
```

The package has the version `0.0.0`; it is for local tests only.

## References

- Versioning rules: `GitVersion.yml` (repository root, same rules as `DgZornoza.Angular.Core`).
- Pipeline: `.github/workflows/pipeline.yml`.
- Governance: `.ai/rules/gov-versioning-release.md`.
