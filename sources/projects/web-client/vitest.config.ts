import { defineConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default defineConfig({
  ...viteConfig,
  test: {
    globals: true,
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
  },
});
