import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { contentPlugin } from './build/content-plugin.ts';

// On GitHub Pages the site lives under /<repo>/; Actions sets GITHUB_REPOSITORY=<owner>/<repo>.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];

export default defineConfig(({ command }) => {
  // A NODE_ENV=development from the shell (e.g. .claude/settings.json) would otherwise yield a dev React bundle.
  if (command === 'build') process.env.NODE_ENV = 'production';
  return {
    base: repo ? `/${repo}/` : '/',
    plugins: [react(), contentPlugin({ contentDir: path.resolve(import.meta.dirname, '../content') })],
    server: { fs: { allow: ['..'] } },
    // Module workers: the worker bundle may contain import() of a runtime blob: URL, which IIFE output cannot hold.
    worker: { format: 'es' as const },
    // Fonts stay files: an inlined data: font breaks the CSP (font-src falls back to 'self').
    // The manifest lets check-bundle.mjs find the solve chunks (TASK-005).
    build: { manifest: true, assetsInlineLimit: (file: string) => (file.endsWith('.woff2') ? false : undefined) },
  };
});
