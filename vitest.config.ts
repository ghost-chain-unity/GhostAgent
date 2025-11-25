/// <reference types="vitest" />
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['apps/**/src/**/*.ts', '!**/*.test.ts', '!**/node_modules/**'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.config.ts',
        '**/*.test.ts',
        '**/index.ts',
      ],
      lines: 70,
      functions: 70,
      branches: 70,
      statements: 70,
      skipFull: true,
    },
    include: ['**/*.test.ts', '**/*.spec.ts'],
    exclude: ['node_modules', 'dist', '.idea', '.git', '.cache'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@db': path.resolve(__dirname, './apps/api/src/db'),
      '@types': path.resolve(__dirname, './apps/api/src/types'),
      '@middleware': path.resolve(__dirname, './apps/api/src/middleware'),
      '@routes': path.resolve(__dirname, './apps/api/src/routes'),
      '@services': path.resolve(__dirname, './apps/api/src/services'),
    },
  },
});
