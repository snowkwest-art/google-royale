import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default defineConfig((env) => mergeConfig(viteConfig(env), {
  test: {
    projects: [
      // Build tests compile the whole content (problems, ladders, 48 SD cards): seconds each, more on a slow runner.
      { extends: true, test: { name: 'build', environment: 'node', include: ['build/**/*.test.ts'], testTimeout: 60_000 } },
      // Tests that read the repository or need Node APIs: *.node.test.ts (TASK-005).
      { extends: true, test: { name: 'node', environment: 'node', include: ['src/**/*.node.test.ts'], testTimeout: 60_000 } },
      {
        extends: true,
        test: {
          name: 'app', environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'], exclude: [...configDefaults.exclude, 'src/**/*.node.test.ts'],
          setupFiles: ['./src/test/setup.ts'], testTimeout: 15_000,
        },
      },
    ],
  },
}));
