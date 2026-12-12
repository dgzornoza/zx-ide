// Runs the Playwright end-to-end tests inside the official Playwright Linux image, the same image the pipeline uses,
// so screenshot baselines are created and compared on Linux from any host. Arguments go to `playwright test`.
// Usage (from sources/projects/web-client): node e2e/support/run-in-docker.mjs [--update-snapshots=changed] [filter]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const webClientDirectory = path.resolve(import.meta.dirname, '..', '..');
const sourcesDirectory = path.resolve(webClientDirectory, '..', '..');

const readJson = (filePath) => {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.error(`Cannot read ${filePath} (${error.message}). Run 'pnpm install' in sources/ first.`);
    process.exit(1);
  }
};
const playwrightVersion = readJson(path.join(webClientDirectory, 'node_modules', '@playwright', 'test', 'package.json')).version;
// The image ships Node without corepack: install the pnpm version pinned in `packageManager`.
const pnpmVersion = readJson(path.join(sourcesDirectory, 'package.json')).packageManager.replace(/^pnpm@/, '');
const image = `mcr.microsoft.com/playwright:v${playwrightVersion}-noble`;

// The host node_modules hold binaries for the host platform: hide them behind anonymous volumes so the container
// installs its own Linux dependencies without touching the host ones.
const projectsWithDependencies = ['.', 'projects/cli', 'projects/vscode-extension', 'projects/web-client'];
const nodeModulesVolumes = projectsWithDependencies.flatMap((project) => ['--volume', path.posix.join('/work', project, 'node_modules')]);

const playwrightArguments = process.argv.slice(2).map((argument) => `'${argument.replaceAll("'", "'\\''")}'`);
const containerScript = [
  `npm install --global --silent pnpm@${pnpmVersion}`,
  'pnpm install --frozen-lockfile --store-dir /pnpm-store',
  `cd projects/web-client && pnpm exec playwright test ${playwrightArguments.join(' ')}`,
].join(' && ');

const result = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '--ipc=host',
    '--volume',
    `${sourcesDirectory}:/work`,
    '--volume',
    'zx-ide-pnpm-store:/pnpm-store',
    ...nodeModulesVolumes,
    '--workdir',
    '/work',
    image,
    '/bin/bash',
    '-c',
    containerScript,
  ],
  { stdio: 'inherit' }
);

if (result.error !== undefined) {
  console.error(`Cannot run docker: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
