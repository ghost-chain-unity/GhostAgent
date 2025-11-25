/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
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
      '@': path.resolve(__dirname, './'),
    },
  },
});
