/// <reference types="vitest" />
/// <reference types="node" />
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['node_modules/', 'dist/', '**/*.test.ts', '**/*.config.ts'],
      all: true,
      skipFull: true,
    },
    include: ['src/**/*.test.ts', 'src/**/*.spec.ts'],
  },
  resolve: {
    alias: {
      '@': __dirname + '/src',
      '@db': __dirname + '/src/db',
      '@types': __dirname + '/src/types',
      '@middleware': __dirname + '/src/middleware',
      '@routes': __dirname + '/src/routes',
      '@services': __dirname + '/src/services',
    },
  },
});
