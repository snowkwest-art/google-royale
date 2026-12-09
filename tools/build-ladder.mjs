#!/usr/bin/env node
// Generates ladder cards (content/ladder/<id>-<slug>/problem.md) from tools/ladder-src/<pattern>.mjs.
//
// Card definition (new format, problem.md only):
//   level, order, slug, title, leetcodeName?, fn | class, params, signature,
//   statement, constraints[], hints[3], solution (md), code, why, complexity[], mistakes[],
//   cases: [{ name, args, expected?, example?, note?, compare? }]   // class cases: { ops, args, expected }
//   check(...args)            independent brute force; must reproduce every `expected`
//   call?(fn, args)           how to invoke the reference (structures, callbacks); default fn(...args)
//   mutates?: number          in-place problems: index of the argument shown as the result
//   validate?(args, out)      for problems with many valid answers (cases without `expected`)
//   showOutput?(value, case)  custom text for the example output
//   exampleParams?: string[]  names shown in examples when they differ from params
//   compare?: 'exact' | 'unordered' | 'unordered-deep' | 'float'
// Legacy definitions with `tests` (the first 16 cards) also write starter.js, solution.js and tests.json.
// The build checks every case against `check` and runs the reference code; nothing else is shipped.
// Usage: node tools/build-ladder.mjs [pattern ...]

import { mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve as gen } from './testgen.js';
import { runTests, compareValues } from './runner.js';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(TOOLS, '../content');
const SRC = path.join(TOOLS, 'ladder-src');
const OUT = path.join(CONTENT, 'ladder');
const LIB_URL = pathToFileURL(path.join(CONTENT, 'lib')).href;
const TIMER = { 0: 10, 1: 20, 2: 35 };

const fmt = (v) => {
  if (Array.isArray(v)) return `[${v.map(fmt).join(', ')}]`;
  if (typeof v === 'string') return JSON.stringify(v);
  return String(v);
};
const yamlSource = (s) =>
  `{ site: ${s.site}, title: ${JSON.stringify(s.title)}, url: ${s.url ?? 'null'}, difficulty: ${s.difficulty} }`;
const stripImports = (code) => code.replace(/^import .*\n+/gm, '').trim();

async function loadReference(def, id) {
  const file = path.join(tmpdir(), `ladder-ref-${id}-${process.pid}-${Date.now()}.mjs`);
  await writeFile(file, def.code.replaceAll('../../lib/', `${LIB_URL}/`));
  const mod = await import(pathToFileURL(file).href);
  await rm(file, { force: true });
  return mod;
}

function runClass(Cls, ops, args) {
  const out = [];
  let obj = null;
  ops.forEach((op, i) => {
    if (i === 0) { obj = new Cls(...args[0]); out.push(null); } else {
      const v = obj[op](...args[i]);
      out.push(v === undefined ? null : v);
    }
  });
  return out;
}

/** Runs one case against the reference; returns the value to display/compare. */
function invoke(def, mod, c) {
  if (def.class) return def.call ? def.call(mod[def.class], structuredClone(c)) : runClass(mod[def.class], c.ops, structuredClone(c.args));
  const fn = mod[def.fn];
  const args = structuredClone(gen(c.args));
  if (def.call) return def.call(fn, args);
  const ret = fn(...args);
  return def.mutates === undefined ? ret : args[def.mutates];
}

function exampleBlock(def, c, shown, i) {
  let block;
  if (def.class) {
    block = `\`\`\`\nInput:\n  ${fmt(c.ops)}\n  ${fmt(c.args)}\nOutput:\n  ${fmt(shown)}\n\`\`\``;
  } else {
    const names = def.exampleParams ?? def.params;
    const input = names.map((p, j) => `${p} = ${fmt(c.args[j])}`).join(', ');
    let output;
    if (def.showOutput) output = def.showOutput(shown, c);
    else if (def.mutates !== undefined) output = `${def.params[def.mutates]} = ${fmt(shown)}  (after the call)`;
    else output = fmt(shown);
    block = `\`\`\`\nInput:  ${input}\nOutput: ${output}\n\`\`\``;
  }
  return `**Example ${i + 1}**\n\n${block}${c.note ? `\n\n${c.note}` : ''}`;
}

function problemMd(def, entry, pattern, examplesMd) {
  const hintTitles = ['направление', 'структура данных или паттерн', 'почти алгоритм'];
  const hints = def.hints.map((h, i) => `<details>\n<summary>Подсказка ${i + 1} · ${hintTitles[i]}</summary>\n\n${h}\n\n</details>`).join('\n\n');
  const fm = [
    '---',
    `id: ${entry.id}`,
    `title: ${def.title}`,
    `source: ${yamlSource(entry.source)}`,
    `pattern: ${pattern}`,
    `level: ${def.level}`,
    `order: ${def.order}`,
    'optional: true',
    `timer_minutes: ${TIMER[def.level]}`,
    def.class ? `class: ${def.class}` : `function: ${def.fn}`,
    `signature: ${JSON.stringify(def.signature)}`,
    'verified: true',
    '---',
  ].join('\n');
  const lcNote = entry.source.site === 'LeetCode' && def.leetcodeName
    ? `\nНа LeetCode ${def.class ? 'класс' : 'функция'} называется \`${def.leetcodeName}\` — переименуй перед отправкой.\n`
    : '';
  return `${fm}

## Statement

${def.statement.trim()}

## Examples

${examplesMd}

## Constraints

${def.constraints.map((c) => `- ${c}`).join('\n')}

## Hints

${hints}

## Solution

${def.solution.trim()}

\`\`\`js
${stripImports(def.code)}
\`\`\`
${lcNote}
## Why it works

${def.why.trim()}

## Complexity

${def.complexity.map((c) => `- ${c}`).join('\n')}

## Common mistakes

${def.mistakes.map((m) => `- ${m}`).join('\n')}
`.replace(/\n{3,}/g, '\n\n');
}

// ---------- legacy (first 16 cards): also starter/solution/tests ----------

function legacyStarter(def) {
  const io = JSON.stringify(def.tests.io ?? {});
  const globals = [/list/i.test(io) && 'ListNode { val, next }', io.includes('tree') && 'TreeNode { val, left, right }'].filter(Boolean);
  const header = globals.length ? `// ${globals.join(' and ')} ${globals.length > 1 ? 'are' : 'is'} available globally.\n\n` : '';
  const doc = def.types.map(([name, type]) => ` * @param {${type}} ${name}`).join('\n');
  return `${header}/**\n${doc}\n * @returns {${def.returns}}\n */\nexport function ${def.fn}(${def.params.join(', ')}) {\n  // your code here\n}\n`;
}

async function buildLegacy(def, entry, pattern, dir) {
  const tests = { function: def.fn, compare: def.tests.compare ?? 'exact', ...(def.tests.io && { io: def.tests.io }), cases: def.tests.cases };
  for (const c of tests.cases.filter((x) => !x.perf)) {
    const want = def.check(...structuredClone(gen(c.args)));
    if (!compareValues(want, gen(c.expected), c.compare ?? tests.compare)) {
      throw new Error(`${entry.id} ${c.name}: check() gives ${JSON.stringify(want)}, expected ${JSON.stringify(c.expected)}`);
    }
  }
  await writeFile(path.join(dir, 'starter.js'), legacyStarter(def));
  await writeFile(path.join(dir, 'solution.js'), `${def.code.trim()}\n`);
  await writeFile(path.join(dir, 'tests.json'), JSON.stringify(tests, null, 2) + '\n');
  const mod = await import(`${pathToFileURL(path.join(dir, 'solution.js')).href}?t=${Date.now()}`);
  const report = runTests(mod, tests);
  if (report.passed !== report.total) throw new Error(`${entry.id}: reference fails`);
  const examples = tests.cases.filter((c) => c.example);
  const md = examples.map((c, i) => exampleBlock({ ...def, mutates: def.tests.io?.result?.mutatedArg }, c, c.expected, i)).join('\n\n');
  await writeFile(path.join(dir, 'problem.md'), problemMd(def, entry, pattern, md));
}

// ---------- new format ----------

async function buildNew(def, entry, pattern, dir) {
  const mod = await loadReference(def, entry.id);
  const mode = def.compare ?? 'exact';
  if (!def.cases?.length) throw new Error(`${entry.id}: no cases`);
  if (!def.cases.some((c) => c.example)) throw new Error(`${entry.id}: no example cases`);
  const shownValues = [];
  for (const c of def.cases) {
    const got = invoke(def, mod, c);
    if ('expected' in c) {
      const want = def.class ? def.check(c.ops, c.args) : def.check(...structuredClone(c.args));
      if (!compareValues(want, c.expected, c.compare ?? mode)) {
        throw new Error(`${entry.id} ${c.name}: check() gives ${JSON.stringify(want)}, expected ${JSON.stringify(c.expected)}`);
      }
      if (!compareValues(got, c.expected, c.compare ?? mode)) {
        throw new Error(`${entry.id} ${c.name}: reference gives ${JSON.stringify(got)}, expected ${JSON.stringify(c.expected)}`);
      }
      shownValues.push(c.expected);
    } else {
      if (!def.validate) throw new Error(`${entry.id} ${c.name}: no expected and no validate()`);
      if (!def.validate(structuredClone(c.args), got)) throw new Error(`${entry.id} ${c.name}: reference output ${JSON.stringify(got)} fails validate()`);
      shownValues.push(got);
    }
  }
  const examplesMd = def.cases
    .map((c, i) => ({ c, shown: shownValues[i] }))
    .filter(({ c }) => c.example)
    .map(({ c, shown }, i) => exampleBlock(def, c, shown, i))
    .join('\n\n');
  await writeFile(path.join(dir, 'problem.md'), problemMd(def, entry, pattern, examplesMd));
}

async function main() {
  const roadmap = JSON.parse(await readFile(path.join(CONTENT, 'roadmap.json'), 'utf8'));
  const wanted = process.argv.slice(2);
  const files = (await readdir(SRC)).filter((f) => f.endsWith('.mjs')).sort();
  await mkdir(OUT, { recursive: true });
  let built = 0;
  for (const file of files) {
    const pattern = file.replace('.mjs', '');
    if (wanted.length && !wanted.includes(pattern)) continue;
    const ladder = roadmap.ladders.find((l) => l.pattern === pattern);
    if (!ladder) throw new Error(`${pattern}: no ladder in roadmap.json`);
    const defs = (await import(pathToFileURL(path.join(SRC, file)).href)).default;
    for (const def of defs) {
      const entry = ladder.levels.find((lv) => lv.level === def.level)?.problems[def.order - 1];
      if (!entry) throw new Error(`${pattern} L${def.level}-${def.order}: no roadmap entry`);
      if (entry.slug !== def.slug) throw new Error(`${entry.id}: slug ${def.slug} != roadmap ${entry.slug}`);
      if (def.hints?.length !== 3) throw new Error(`${entry.id}: need 3 hints`);
      const dir = path.join(OUT, `${entry.id}-${def.slug}`);
      await mkdir(dir, { recursive: true });
      if (def.tests) await buildLegacy(def, entry, pattern, dir);
      else await buildNew(def, entry, pattern, dir);
      built++;
    }
  }
  console.log(`ladder cards built: ${built}`);
}

await main();
