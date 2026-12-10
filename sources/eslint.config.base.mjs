// Shared ESLint flat config for every project in the workspace.
// Each project's `eslint.config.mjs` calls `defineProjectConfig` and adds only what is specific to it.
import eslintJavascript from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import typescriptEslint from 'typescript-eslint';

/**
 * Builds the flat config of one project on top of the shared workspace rules.
 * @param {object} options
 * @param {string[]} [options.ignores] Extra ignore globs, added to `dist/**` and `node_modules/**`.
 * @param {Record<string, boolean | 'readonly' | 'writable' | 'off'>} options.environmentGlobals Globals of the project runtime (`globals.node`, `globals.browser`).
 * @param {import('typescript-eslint').ConfigArray} [options.projectConfigs] Project-specific configs, applied after the recommended presets.
 */
export function defineProjectConfig({ ignores = [], environmentGlobals, projectConfigs = [] }) {
  return typescriptEslint.config(
    { ignores: ['dist/**', 'node_modules/**', ...ignores] },
    { languageOptions: { globals: environmentGlobals } },
    eslintJavascript.configs.recommended,
    ...typescriptEslint.configs.recommended,
    ...projectConfigs,
    {
      files: ['**/*.{ts,vue}'],
      rules: {
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      },
    },
    {
      files: ['**/*.{js,cjs}'],
      languageOptions: { sourceType: 'commonjs' },
      rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
    eslintPluginPrettierRecommended
  );
}
