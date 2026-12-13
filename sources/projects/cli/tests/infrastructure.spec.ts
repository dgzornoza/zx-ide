import { describe, expect, it } from 'vitest';

import packageJson from '../package.json';
import { ZX_ZXIDE_CLI_VERSION } from 'src/infrastructure';

describe('ZX_ZXIDE_CLI_VERSION', () => {
  it('is the version of the cli package, which the pipeline writes before the build', () => {
    expect(ZX_ZXIDE_CLI_VERSION).toBe(packageJson.version);
  });
});
