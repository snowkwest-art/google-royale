import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default defineConfig((env) => mergeConfig(viteConfig(env), {
  test: {
    projects: [
      { extends: true, test: { name: 'build', environment: 'node', include: ['build/**/*.test.ts'] } },
      { extends: true, test: { name: 'app', environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'], setupFiles: ['./src/test/setup.ts'], testTimeout: 15_000 } },
    ],
  },
}));
