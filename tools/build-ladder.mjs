#!/usr/bin/env node
// Generates ladder cards (content/ladder/<id>-<slug>/problem.md) from tools/ladder-src/<pattern>.mjs.
//
// Card definition (new format, problem.md only):
//   level, order, slug, title, leetcodeName?, fn | class, params, signature,
//   statement, constraints[], hints[3], solution (md), code, why, complexity[], mistakes[],
//   cases: [{ name, args, expected?, example?, note?, compare? }]   // class cases: { ops, args, expected }
//   check(...args)            independent brute force; must reproduce every `expected`
//   io?: { args?, result? }   runner io types (content/schema.ts): lists, trees, callbacks, special results.
//                             The reference is run through the same runner as the emitted tests.json.
//   mutates?: number          in-place problems: index of the argument shown as the result (io.result.mutatedArg)
//   validate?(args, out)      for problems with many valid answers (cases without `expected`); the build
//                             enumerates the valid permutations of args[0] into `expectedAnyOf` (<= 7 elements)
//   case.limits?: { reads?, calls? }  deterministic complexity limits, passed through to tests.json
//   showOutput?(value, case)  custom text for the example output
//   exampleParams?: string[]  names shown in examples when they differ from params
//   compare?: 'exact' | 'unordered' | 'unordered-deep' | 'float' | 'pattern'
// Legacy definitions with `tests` (the first 16 cards) also write starter.js, solution.js and tests.json.
// New-format definitions get the same three files via toTestsFile() (TASK-008).
// The build checks every case against `check` and runs the reference code; nothing else is shipped.
// Usage: node tools/build-ladder.mjs [pattern ...]

import { mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve as gen } from './testgen.js';
import { runTests, compareValues, evaluateCase } from './runner.js';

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

/** Runs one case of the emitted tests.json against the reference, through the runner; returns the encoded answer. */
const invoke = (mod, tests, testCase) => evaluateCase(mod, tests, testCase).got;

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

/** Comment about the globals the site provides, when io hands lists or trees to the function. */
function globalsHeader(ioObj) {
  const io = JSON.stringify(ioObj ?? {});
  const globals = [/list|tail/i.test(io) && 'ListNode { val, next }', io.includes('tree') && 'TreeNode { val, left, right }'].filter(Boolean);
  return globals.length ? `// ${globals.join(' and ')} ${globals.length > 1 ? 'are' : 'is'} available globally.\n\n` : '';
}

function legacyStarter(def) {
  const header = globalsHeader(def.tests.io);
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

// ---------- new format: tests.json / starter.js / solution.js ----------

/** Why a new-format definition cannot be turned into tests.json (null when it can). */
function unsupportedReason(def) {
  if (def.cases.some((c) => !('expected' in c)) && !def.validate) return 'case without expected';
  return null;
}

/** All distinct orderings of an array (for validate problems; callers keep the array short). */
function permutations(arr) {
  if (arr.length <= 1) return [arr];
  const seen = new Set();
  const out = [];
  arr.forEach((x, i) => {
    if (seen.has(x)) return;
    seen.add(x);
    for (const rest of permutations([...arr.slice(0, i), ...arr.slice(i + 1)])) out.push([x, ...rest]);
  });
  return out;
}

/** The valid answers of a case that has no `expected`: every permutation of args[0] that validate() accepts. */
function validAnswers(def, c) {
  const nums = c.args[0];
  if (!Array.isArray(nums) || nums.length > 7) throw new Error(`${def.title} ${c.name}: validate cases need an array of at most 7 elements as args[0]`);
  const options = permutations(nums).filter((p) => def.validate(structuredClone(c.args), p));
  if (options.length === 0) throw new Error(`${def.title} ${c.name}: validate() accepts no permutation`);
  if (options.length > 50) throw new Error(`${def.title} ${c.name}: ${options.length} valid answers, too many for expectedAnyOf`);
  return options;
}

/** Long arrays of one repeated primitive become a `repeat` generator (keeps tests.json small). */
function compact(v) {
  if (!Array.isArray(v)) return v;
  const first = v[0];
  if (v.length >= 30 && ['number', 'string', 'boolean'].includes(typeof first) && v.every((x) => x === first)) {
    return { $gen: 'repeat', value: first, count: v.length, as: 'array' };
  }
  return v.map(compact);
}

/** Turns a new-format definition into a TestsFile (content/schema.ts), or null when unsupported. */
function toTestsFile(def) {
  if (unsupportedReason(def)) return null;
  const cases = def.cases.map((c) => {
    const out = { name: c.name };
    if (c.example) out.example = true;
    if (c.compare) out.compare = c.compare;
    if (def.class) out.ops = c.ops;
    if (c.limits) out.limits = c.limits;
    // A case written with `$gen` keeps its generator; plain long arrays are compacted.
    const same = (a, b) => JSON.stringify(gen(a)) === JSON.stringify(gen(b));
    out.args = JSON.stringify(c.args).includes('"$gen"') ? c.args : compact(c.args);
    if ('expected' in c) out.expected = JSON.stringify(c.expected).includes('"$gen"') ? c.expected : compact(c.expected);
    else out.expectedAnyOf = validAnswers(def, { ...c, args: gen(c.args) });
    if (!same(out.args, c.args) || ('expected' in c && !same(out.expected, c.expected))) {
      throw new Error(`${def.title} ${c.name}: compaction changed the case`);
    }
    return out;
  });
  const compare = def.compare ?? 'exact';
  if (def.class) return { class: def.class, compare, cases };
  if (def.mutates !== undefined && def.io?.result) throw new Error(`${def.title}: mutates and io.result together`);
  const io = def.mutates !== undefined ? { ...def.io, result: { mutatedArg: def.mutates } } : def.io;
  return { function: def.fn, compare, ...(io && { io }), cases };
}

/** Splits at top-level commas / semicolons (types may contain brackets and generics). */
function splitTop(text, sep) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if ('([{<'.includes(ch)) depth++;
    if (')]}>'.includes(ch) && !(ch === '>' && cur.endsWith('='))) depth--;
    if (ch === sep && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

/** 'name(a: T, b: U): R' -> { name, params: [[a, T], [b, U]], returns: R } */
function parseSignature(sig) {
  const m = /^(?:new\s+)?(\w+)\((.*)\)\s*(?::\s*(.+))?$/s.exec(sig.trim());
  if (!m) throw new Error(`cannot parse signature: ${sig}`);
  const params = splitTop(m[2], ',').map((p) => {
    const i = p.indexOf(':');
    return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
  });
  return { name: m[1], params, returns: m[3]?.trim() };
}

const jsdoc = (params, returns) =>
  `/**\n${params.map(([n, t]) => ` * @param {${t}} ${n}`).join('\n')}${params.length ? '\n' : ''} * @returns {${returns}}\n */`;

function newStarter(def) {
  if (def.class) {
    const methods = splitTop(def.signature, ';').map(parseSignature);
    const ctor = methods.shift();
    const body = methods
      .map((m) => `${jsdoc(m.params, m.returns).replace(/^/gm, '  ')}\n  ${m.name}(${m.params.map(([n]) => n).join(', ')}) {\n    // your code here\n  }`)
      .join('\n\n');
    const ctorDoc = ctor.params.length
      ? `  /**\n${ctor.params.map(([n, t]) => `   * @param {${t}} ${n}`).join('\n')}\n   */\n  constructor(${ctor.params.map(([n]) => n).join(', ')}) {\n    // your code here\n  }\n\n`
      : '';
    return `export class ${def.class} {\n${ctorDoc}${body}\n}\n`;
  }
  const sig = parseSignature(def.signature);
  if (sig.params.length !== def.params.length) throw new Error(`${def.fn}: signature params do not match params`);
  return `${globalsHeader(def.io)}${jsdoc(sig.params, sig.returns ?? 'void')}\nexport function ${def.fn}(${def.params.join(', ')}) {\n  // your code here\n}\n`;
}

// ---------- new format ----------

async function buildNew(def, entry, pattern, dir) {
  const mod = await loadReference(def, entry.id);
  const mode = def.compare ?? 'exact';
  if (!def.cases?.length) throw new Error(`${entry.id}: no cases`);
  if (!def.cases.some((c) => c.example)) throw new Error(`${entry.id}: no example cases`);
  const reason = unsupportedReason(def);
  if (reason) throw new Error(`${entry.id}: ${reason}`);
  const tests = toTestsFile(def);
  const shownValues = [];
  def.cases.forEach((c, i) => {
    const testCase = tests.cases[i];
    const got = invoke(mod, tests, testCase);
    if ('expected' in c) {
      const args = structuredClone(gen(c.args));
      const want = def.class ? def.check(c.ops, args) : def.check(...args);
      // For a 'pattern' case check() returns the pattern itself, so it is compared exactly.
      const checkMode = (c.compare ?? mode) === 'pattern' ? 'exact' : c.compare ?? mode;
      if (!compareValues(want, gen(c.expected), checkMode)) {
        throw new Error(`${entry.id} ${c.name}: check() gives ${JSON.stringify(want)}, expected ${JSON.stringify(c.expected)}`);
      }
      if (!compareValues(got, gen(c.expected), c.compare ?? mode)) {
        throw new Error(`${entry.id} ${c.name}: reference gives ${JSON.stringify(got)}, expected ${JSON.stringify(c.expected)}`);
      }
      shownValues.push(c.expected);
    } else {
      if (!def.validate(structuredClone(gen(c.args)), got)) throw new Error(`${entry.id} ${c.name}: reference output ${JSON.stringify(got)} fails validate()`);
      shownValues.push(got);
    }
  });
  const examplesMd = def.cases
    .map((c, i) => ({ c, shown: shownValues[i] }))
    .filter(({ c }) => c.example)
    .map(({ c, shown }, i) => exampleBlock(def, c, shown, i))
    .join('\n\n');
  await writeFile(path.join(dir, 'problem.md'), problemMd(def, entry, pattern, examplesMd));
  await writeFile(path.join(dir, 'starter.js'), newStarter(def));
  await writeFile(path.join(dir, 'solution.js'), `${def.code.trim()}\n`);
  await writeFile(path.join(dir, 'tests.json'), JSON.stringify(tests, null, 2) + '\n');
  const size = Buffer.byteLength(JSON.stringify(tests));
  if (size > 5 * 1024) throw new Error(`${entry.id}: tests.json is ${size} bytes minified, the limit is 5 KB`);
  const solution = await import(`${pathToFileURL(path.join(dir, 'solution.js')).href}?t=${Date.now()}`);
  const report = runTests(solution, tests);
  if (report.passed !== report.total) throw new Error(`${entry.id}: emitted solution.js fails emitted tests.json (${report.passed}/${report.total})`);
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
      else {
        await buildNew(def, entry, pattern, dir);
      }
      built++;
    }
  }
  console.log(`ladder cards built: ${built}`);
}

await main();
