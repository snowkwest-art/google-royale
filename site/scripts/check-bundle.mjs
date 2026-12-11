#!/usr/bin/env node
// NFR-001: the JavaScript loaded before first paint (entry + modulepreload) must stay under the gzip budget.
// TASK-005: the solve mode (page + CodeMirror) has its own budget and must not leak into any other chunk.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 200;
const SOLVE_BUDGET_KB = 180;
const dist = path.resolve(import.meta.dirname, '../dist');
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
const gzipKb = (file) => gzipSync(readFileSync(path.join(dist, file))).length / 1024;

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
  const kb = gzipKb(ref);
  total += kb;
  console.log(`${ref.padEnd(40)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`initial JS: ${total.toFixed(1)} KB gzip (budget ${BUDGET_KB} KB)`);
let failed = total > BUDGET_KB;
if (failed) console.error('check-bundle: initial JS is over budget');

// ---- the solve mode ----
const manifest = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8'));
const keyEnding = (suffix) => Object.keys(manifest).find((k) => k.endsWith(suffix));
const entryKey = Object.keys(manifest).find((k) => manifest[k].isEntry);
const roots = ['features/problem/solve/SolvePage.tsx', 'features/problem/solve/editor/CodeEditor.tsx'].map(keyEnding);
if (!entryKey || roots.some((k) => !k)) {
  console.error('check-bundle: the solve chunks are not in dist/.vite/manifest.json');
  process.exit(1);
}
const closure = (keys, seen = new Set()) => {
  for (const k of keys) {
    if (seen.has(k)) continue;
    seen.add(k);
    closure(manifest[k].imports ?? [], seen);
  }
  return seen;
};
const initial = closure([entryKey]);
// Static imports only: the per-problem chunks (cards, tests.json, solutions) are loaded on demand and cost nothing up front.
const solveFiles = new Set([...closure(roots)].filter((k) => !initial.has(k)).map((k) => manifest[k].file));
let solveTotal = 0;
for (const file of solveFiles) {
  const kb = gzipKb(file);
  solveTotal += kb;
  console.log(`  solve: ${file.padEnd(34)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`solve mode JS: ${solveTotal.toFixed(1)} KB gzip (budget ${SOLVE_BUDGET_KB} KB)`);
if (solveTotal > SOLVE_BUDGET_KB) {
  console.error('check-bundle: the solve mode is over budget');
  failed = true;
}

const assets = readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => `assets/${f}`);
const text = (file) => readFileSync(path.join(dist, file), 'utf8');

// CodeMirror stays out of every other chunk (the reading page, the worker...). `cm-content` is a class name
// that @codemirror/view writes into its base theme, so it is a reliable marker of the library.
const CM = 'cm-content';
if (![...solveFiles].some((f) => text(f).includes(CM))) {
  console.error(`check-bundle: marker "${CM}" not found in the solve chunks: this check would pass vacuously`);
  failed = true;
}
const leaked = assets.filter((f) => !solveFiles.has(f) && text(f).includes(CM));
if (leaked.length) {
  console.error(`check-bundle: CodeMirror leaked into: ${leaked.join(', ')}`);
  failed = true;
}

// D4: no hints. The theme strings of autocomplete are in any build with javascript() (measured), so they cannot be
// the marker; `aria-autocomplete` is set only by autocompletion() itself (measured: 0 without it, 2 with it).
const HINTS = ['aria-autocomplete', 'cm-lintRange', 'cm-diagnostic', 'cm-tooltip-lint'];
const found = HINTS.filter((m) => [...solveFiles].some((f) => text(f).includes(m)));
if (found.length) {
  console.error(`check-bundle: hint machinery found in the solve chunks: ${found.join(', ')}`);
  failed = true;
}

for (const f of assets.filter((a) => /\/worker-/.test(a))) console.log(`  worker: ${f.padEnd(34)} ${gzipKb(f).toFixed(1)} KB gzip`);
if (failed) process.exit(1);
