import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Absolute path of a file in `e2e/fixtures/`. */
export function fixturePath(fileName: string): string {
  return fileURLToPath(new URL(`../fixtures/${fileName}`, import.meta.url));
}

/** Contents of a file in `e2e/fixtures/`. */
export function readFixture(fileName: string): Buffer {
  return readFileSync(fixturePath(fileName));
}
