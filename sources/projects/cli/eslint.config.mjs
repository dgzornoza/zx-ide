import globals from 'globals';
import { defineProjectConfig } from '../../eslint.config.base.mjs';

export default defineProjectConfig({
  ignores: ['out/**', 'media/**', '.vscode-test/**', 'templates/**'],
  environmentGlobals: globals.node,
  projectConfigs: [
    {
      files: ['**/*.ts'],
      languageOptions: {
        parserOptions: {
          projectService: true,
          tsconfigRootDir: import.meta.dirname,
        },
      },
      rules: {
        '@typescript-eslint/no-floating-promises': 'error',
        'require-await': 'error',
      },
    },
  ],
});
