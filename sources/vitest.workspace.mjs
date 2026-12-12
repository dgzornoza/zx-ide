// Runs the unit tests of every project with one command (`pnpm test:unit` from `sources/`).
// Each entry uses the project's own `vitest.config.*` (aliases, environment, includes).
export default ['projects/cli', 'projects/vscode-extension', 'projects/web-client'];
