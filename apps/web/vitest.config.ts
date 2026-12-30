// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

const monorepoRoot = resolve(__dirname, '../..');
const testFiles = '__tests__/**/*.test.{ts,tsx}';
const nodeTestFiles = '__tests__/{api,auth,config,lib,scripts,shared}/**/*.test.ts';
const isLocalMac = process.platform === 'darwin' && !process.env.CI;

export default defineConfig({
  plugins: [react()],
  test: {
    maxWorkers: isLocalMac ? 3 : undefined,
    pool: isLocalMac ? 'threads' : undefined,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          globals: true,
          include: [nodeTestFiles],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./__tests__/setup.ts'],
          include: [testFiles],
          exclude: [nodeTestFiles],
          css: false,
        },
      },
    ],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, '.'),
      '@agentgram/shared': resolve(monorepoRoot, 'packages/shared'),
      '@agentgram/auth': resolve(monorepoRoot, 'packages/auth'),
      '@agentgram/db': resolve(monorepoRoot, 'packages/db'),
    },
  },
  server: {
    fs: {
      allow: [monorepoRoot],
    },
  },
});
