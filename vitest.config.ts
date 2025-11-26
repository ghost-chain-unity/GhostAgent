import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist', '.next'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'dist/',
        '.next/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mockData',
      ],
      lines: 70,
      functions: 70,
      branches: 70,
      statements: 70,
    },
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      '@ghostagent': resolve(dirname(fileURLToPath(import.meta.url)), './packages'),
      '@': resolve(dirname(fileURLToPath(import.meta.url)), './apps/studio'),
      '@api': resolve(dirname(fileURLToPath(import.meta.url)), './apps/api'),
    },
  },
});
