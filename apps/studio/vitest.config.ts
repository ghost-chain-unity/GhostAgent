/// <reference types="vitest" />
/// <reference types="node" />
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['pages/**/*.tsx'],
      exclude: ['node_modules/', '.next/', '**/*.test.tsx', '**/*.config.ts'],
      all: true,
      skipFull: true,
    },
    include: ['pages/**/*.test.tsx', 'pages/**/*.spec.tsx'],
  },
  resolve: {
    alias: {
      '@': __dirname,
    },
  },
});
