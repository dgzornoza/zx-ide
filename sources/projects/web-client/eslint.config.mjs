import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import typescriptEslint from 'typescript-eslint';
import { defineProjectConfig } from '../../eslint.config.base.mjs';

export default defineProjectConfig({
  ignores: ['coverage/**'],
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
      files: ['*.config.{ts,cjs,mjs}', '**/*.cjs'],
      languageOptions: { globals: globals.node },
    },
  ],
});
