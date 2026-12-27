import { defineConfig, configDefaults } from 'vitest/config';

// GitHub Pages serves this project from its repository-name subpath.
export default defineConfig({
  base: '/crypto-lab-random-planes/',
  build: { target: 'es2022', outDir: 'dist' },
  test: {
    include: ['src/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
