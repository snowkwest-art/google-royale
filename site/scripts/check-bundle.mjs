#!/usr/bin/env node
// NFR-001: the JavaScript loaded before first paint (entry + modulepreload) must stay under the gzip budget.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 200;
const dist = path.resolve(import.meta.dirname, '../dist');
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');

const refs = [
  ...html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g),
  ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g),
].map((m) => m[1].slice(m[1].indexOf('assets/'))); // drop the GitHub Pages base path

if (refs.length === 0) {
  console.error('check-bundle: no module scripts found in dist/index.html');
  process.exit(1);
}

let total = 0;
for (const ref of refs) {
  const kb = gzipSync(readFileSync(path.join(dist, ref))).length / 1024;
  total += kb;
  console.log(`${ref.padEnd(40)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`initial JS: ${total.toFixed(1)} KB gzip (budget ${BUDGET_KB} KB)`);
if (total > BUDGET_KB) {
  console.error('check-bundle: over budget');
  process.exit(1);
}
