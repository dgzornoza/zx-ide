import pluginPlaywright from 'eslint-plugin-playwright';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import typescriptEslint from 'typescript-eslint';
import { defineProjectConfig } from '../../eslint.config.base.mjs';

export default defineProjectConfig({
  ignores: ['coverage/**', 'test-results/**', 'playwright-report/**', 'blob-report/**'],
  environmentGlobals: globals.browser,
  projectConfigs: [
    ...pluginVue.configs['flat/recommended'],
    {
      files: ['**/*.vue'],
      languageOptions: {
        parserOptions: { parser: typescriptEslint.parser },
      },
    },
    {
      files: ['*.config.{ts,cjs,mjs}', '**/*.cjs', 'e2e/support/*.mjs'],
      languageOptions: { globals: globals.node },
    },
    // End-to-end tests (Playwright): the plugin's recommended rules
    {
      ...pluginPlaywright.configs['flat/recommended'],
      files: ['e2e/**/*.ts'],
    },
  ],
});
