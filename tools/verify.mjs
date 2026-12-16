#!/usr/bin/env node
// Verify every problem in content/problems:
//   1. lint problem.md: frontmatter fields, section order, 3 hints, solution steps;
//   2. tests.json: >= 8 cases, >= 1 perf case, names unique, function/class matches frontmatter;
//   3. run solution.js against all tests (must pass);
//   4. starter.js exports the same function/class;
//   5. run the brute-force code from "### 1." of the Solution against perf cases in a worker
//      with a hard timeout — the perf case must reject it (TLE), otherwise it is not a perf test;
//   6. cross-check with roadmap.json (week, date, format, source url).
// Usage: node tools/verify.mjs [--fix-verified] [id-prefix]

import { readdir, readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import YAML from 'yaml';
import { runTests } from './runner.js';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(TOOLS, '../content');
const SECTIONS = [
  'Statement', 'Examples', 'Constraints', 'Hints', 'Solution',
  'Why it works', 'Complexity', 'Common mistakes', 'Follow-ups', 'Re-solve checklist',
];
const REQUIRED_FM = [
  'id', 'title', 'source', 'week', 'date', 'phase', 'format', 'patterns',
  'prerequisites', 'timer_minutes', 'signature', 'verified',
];

const args = process.argv.slice(2);
const fixVerified = args.includes('--fix-verified');
const filter = args.find((a) => !a.startsWith('--')) ?? '';

export function parseProblemMd(text) {
  // A Windows checkout with core.autocrlf=true yields CRLF; normalise before matching.
  const m = text.replace(/\r\n?/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('No frontmatter');
  const fm = YAML.parse(m[1]);
  const body = m[2];
  const sections = [];
  const re = /^## (.+)$/gm;
  let match;
  const heads = [];
  while ((match = re.exec(body))) heads.push({ title: match[1].trim(), index: match.index, end: re.lastIndex });
  heads.forEach((h, i) => {
    const content = body.slice(h.end, i + 1 < heads.length ? heads[i + 1].index : body.length).trim();
    sections.push({ title: h.title, content });
  });
  return { fm, body, sections };
}

function lint(fm, sections, tests, dir) {
  const issues = [];
  for (const key of REQUIRED_FM) if (fm[key] === undefined) issues.push(`frontmatter: missing ${key}`);
  if (!fm.function && !fm.class) issues.push('frontmatter: needs function or class');
  for (const key of ['site', 'title', 'difficulty']) {
    if (!fm.source?.[key]) issues.push(`frontmatter: source.${key} missing`);
  }
  if (!fm.source?.url) issues.push('frontmatter: source.url missing');
  if (!dir.startsWith(`${fm.id}-`)) issues.push(`folder ${dir} does not start with id ${fm.id}`);
  const titles = sections.map((s) => s.title);
  if (titles.join('|') !== SECTIONS.join('|')) {
    issues.push(`sections: expected [${SECTIONS.join(', ')}], got [${titles.join(', ')}]`);
  }
  const get = (t) => sections.find((s) => s.title === t)?.content ?? '';
  const hints = (get('Hints').match(/<details>/g) ?? []).length;
  if (hints !== 3) issues.push(`hints: expected 3 <details>, got ${hints}`);
  if (/```/.test(get('Hints'))) issues.push('hints: contain code');
  for (const step of ['### 1.', '### 2.', '### 3.']) {
    if (!get('Solution').includes(step)) issues.push(`solution: missing "${step}"`);
  }
  const followUps = (get('Follow-ups').match(/<details>/g) ?? []).length;
  if (followUps < 2 || followUps > 3) issues.push(`follow-ups: expected 2-3, got ${followUps}`);
  const checklist = get('Re-solve checklist').split('\n').filter((l) => /^- /.test(l));
  if (checklist.length !== 3) issues.push(`re-solve checklist: expected 3 lines, got ${checklist.length}`);
  // tests.json (optional since the cards-only decision)
  if (!tests) return issues;
  if (tests.cases.length < 8) issues.push(`tests: ${tests.cases.length} < 8`);
  if (!tests.cases.some((c) => c.perf)) issues.push('tests: no perf case');
  const names = tests.cases.map((c) => c.name);
  if (new Set(names).size !== names.length) issues.push('tests: duplicate case names');
  if (fm.function && tests.function !== fm.function) issues.push('tests.function != frontmatter.function');
  if (fm.class && tests.class !== fm.class) issues.push('tests.class != frontmatter.class');
  return issues;
}

const LIB = pathToFileURL(path.join(CONTENT, 'lib')).href;
const LIB_IMPORTS = `import { ListNode, TreeNode, GraphNode } from '${LIB}/structures.js';\nimport { MinHeap } from '${LIB}/heap.js';\n`;

function extractBrute(sections, exportName) {
  const sol = sections.find((s) => s.title === 'Solution')?.content ?? '';
  const start = sol.indexOf('### 1.');
  const end = sol.indexOf('### 2.');
  const block = sol.slice(start, end).match(/```js\n([\s\S]*?)```/);
  return block ? `${LIB_IMPORTS}${block[1]}\nexport { ${exportName} };\n` : null;
}

function runBruteInWorker(modulePath, testsPath, timeoutMs) {
  const workerCode = `
    import { parentPort, workerData } from 'node:worker_threads';
    import { readFileSync } from 'node:fs';
    const { runTests } = await import(workerData.runner);
    const mod = await import(workerData.mod);
    const tests = JSON.parse(readFileSync(workerData.tests, 'utf8'));
    parentPort.postMessage(runTests(mod, tests, { only: 'perf' }));
  `;
  return new Promise((done) => {
    const worker = new Worker(workerCode, {
      eval: true,
      workerData: {
        runner: pathToFileURL(path.join(TOOLS, 'runner.js')).href,
        mod: pathToFileURL(modulePath).href,
        tests: testsPath,
      },
    });
    const timer = setTimeout(() => { worker.terminate(); done({ killed: true }); }, timeoutMs);
    worker.on('message', (report) => { clearTimeout(timer); worker.terminate(); done({ report }); });
    worker.on('error', (err) => { clearTimeout(timer); done({ error: String(err) }); });
  });
}

const LEGACY_PERF_LADDER = new Set([
  'big-o-l0-1-min-max-sum',
  'big-o-l0-2-concatenation-of-array',
  'big-o-l0-3-richest-customer-wealth',
  'big-o-l1-1-plus-one',
  'big-o-l1-2-pascals-triangle',
  'big-o-l1-3-third-maximum-number',
  'big-o-l2-1-rotate-array',
  'big-o-l2-2-best-time-to-buy-and-sell-stock-ii',
  'hash-map-l0-1-most-frequent-word',
  'hash-map-l0-2-jewels-and-stones',
  'hash-map-l0-3-number-of-good-pairs',
  'hash-map-l1-1-first-unique-character-in-a-string',
  'hash-map-l1-2-intersection-of-two-arrays',
  'hash-map-l1-3-isomorphic-strings',
  'hash-map-l2-1-group-anagrams',
  'hash-map-l2-2-longest-consecutive-sequence',
]);

async function main() {
  const roadmap = JSON.parse(await readFile(path.join(CONTENT, 'roadmap.json'), 'utf8'));
  const planned = new Map();
  for (const week of roadmap.weeks) for (const p of week.problems) planned.set(p.id, { ...p, week: week.id, phase: week.phase });
  for (const level of roadmap.pool.levels) for (const p of level.problems) planned.set(p.id, { ...p, pool: level.level });

  const dirs = (await readdir(path.join(CONTENT, 'problems'))).filter((d) => d.startsWith(filter)).sort();
  const tmp = await mkdtemp(path.join(tmpdir(), 'brute-'));
  const rows = [];
  let failed = 0;

  for (const dir of dirs) {
    const base = path.join(CONTENT, 'problems', dir);
    const mdPath = path.join(base, 'problem.md');
    const md = await readFile(mdPath, 'utf8');
    const { fm, sections } = parseProblemMd(md);
    const testsPath = path.join(base, 'tests.json');
    let tests = null;
    try { tests = JSON.parse(await readFile(testsPath, 'utf8')); } catch { /* problem.md-only card */ }
    const issues = lint(fm, sections, tests, dir);
    const exportName = fm.function ?? fm.class;

    // roadmap cross-check
    const plan = planned.get(fm.id);
    if (!plan) issues.push('not found in roadmap.json');
    else {
      if (plan.week && plan.week !== fm.week) issues.push(`week ${fm.week} != roadmap ${plan.week}`);
      if (plan.date && plan.date !== String(fm.date)) issues.push(`date ${fm.date} != roadmap ${plan.date}`);
      if (plan.format && plan.format !== fm.format) issues.push(`format ${fm.format} != roadmap ${plan.format}`);
      if (plan.phase && plan.phase !== fm.phase) issues.push(`phase ${fm.phase} != roadmap ${plan.phase}`);
      if (plan.source.url !== fm.source.url) issues.push('source.url differs from roadmap');
      if (plan.source.difficulty !== fm.source.difficulty) issues.push('source.difficulty differs from roadmap');
    }

    if (!tests) {
      if (fm.verified !== true) issues.push('verified must be true (reference code checked during authoring)');
      if (issues.length) failed++;
      rows.push({ id: fm.id, tests: 'md-only', perfMs: '-', brute: '-', issues });
      continue;
    }

    // starter
    const starter = await import(pathToFileURL(path.join(base, 'starter.js')).href);
    if (typeof starter[exportName] !== 'function') issues.push(`starter.js does not export ${exportName}`);

    // reference solution
    const solution = await import(pathToFileURL(path.join(base, 'solution.js')).href);
    const report = runTests(solution, tests);
    const allPass = report.passed === report.total;
    for (const c of report.cases.filter((c) => !c.ok)) issues.push(`FAIL ${c.name}: ${c.error}${c.got !== undefined ? ` got=${JSON.stringify(c.got)} expected=${JSON.stringify(c.expected)}` : ''}`);
    const perfMs = report.cases.filter((c) => c.perf).map((c) => c.ms);

    // brute force must fail perf cases
    let brute = 'n/a';
    const bruteCode = extractBrute(sections, exportName);
    if (!bruteCode) issues.push('solution: no ```js block under "### 1."');
    else {
      const bruteFile = path.join(tmp, `${dir}.mjs`);
      await writeFile(bruteFile, bruteCode);
      const limit = Math.max(...tests.cases.filter((c) => c.perf).map((c) => c.timeLimitMs ?? 1000));
      const res = await runBruteInWorker(bruteFile, testsPath, limit * 4);
      if (res.killed) brute = 'TLE (killed)';
      else if (res.error) { brute = 'error'; issues.push(`brute: ${res.error}`); }
      else if (res.report.passed < res.report.total) brute = `rejected: ${res.report.cases.find((c) => !c.ok).error}`;
      else if (tests.bruteMayPass) brute = `passes (expected: ${tests.bruteMayPass})`;
      else { brute = 'PASSES perf'; issues.push('perf case does not reject brute force'); }
    }

    // verified flag
    if (fixVerified && fm.verified !== allPass) {
      await writeFile(mdPath, md.replace(/^verified: (true|false)$/m, `verified: ${allPass}`));
      fm.verified = allPass;
    }
    if (fm.verified !== allPass) issues.push(`verified: ${fm.verified} but tests ${allPass ? 'pass' : 'fail'}`);

    if (issues.length) failed++;
    rows.push({ id: fm.id, tests: `${report.passed}/${report.total}`, perfMs: perfMs.join(', '), brute, issues });
  }

  // ladder cards: lighter format, optional, no brute check
  const LADDER_SECTIONS = ['Statement', 'Examples', 'Constraints', 'Hints', 'Solution', 'Why it works', 'Complexity', 'Common mistakes'];
  const ladderEntries = new Map();
  for (const l of roadmap.ladders ?? []) for (const lv of l.levels) for (const e of lv.problems) ladderEntries.set(e.id, { ...e, pattern: l.pattern, level: lv.level });
  const ladderDir = path.join(CONTENT, 'ladder');
  let ladderDirs = [];
  try { ladderDirs = (await readdir(ladderDir)).filter((d) => d.startsWith(filter)).sort(); } catch { /* no ladder yet */ }
  for (const dir of ladderDirs) {
    const base = path.join(ladderDir, dir);
    const mdPath = path.join(base, 'problem.md');
    const md = await readFile(mdPath, 'utf8');
    const { fm, sections } = parseProblemMd(md);
    const testsPath = path.join(base, 'tests.json');
    let tests = null;
    try { tests = JSON.parse(await readFile(testsPath, 'utf8')); } catch { /* problem.md-only card */ }
    const issues = [];
    for (const key of ['id', 'title', 'source', 'pattern', 'level', 'order', 'optional', 'timer_minutes', 'signature', 'verified']) {
      if (fm[key] === undefined) issues.push(`frontmatter: missing ${key}`);
    }
    if (!fm.function && !fm.class) issues.push('frontmatter: needs function or class');
    if (fm.optional !== true) issues.push('optional must be true');
    if (!dir.startsWith(`${fm.id}-`)) issues.push(`folder ${dir} does not start with id ${fm.id}`);
    const titles = sections.map((x) => x.title);
    if (titles.join('|') !== LADDER_SECTIONS.join('|')) issues.push(`sections: got [${titles.join(', ')}]`);
    const hintsMd = sections.find((x) => x.title === 'Hints')?.content ?? '';
    if ((hintsMd.match(/<details>/g) ?? []).length !== 3) issues.push('hints: expected 3');
    if (/```/.test(hintsMd)) issues.push('hints: contain code');
    if ((sections.find((x) => x.title === 'Examples')?.content.match(/\*\*Example \d+\*\*/g) ?? []).length < 2) issues.push('examples: expected at least 2');
    const entry = ladderEntries.get(fm.id);
    if (!entry) issues.push('not found in roadmap.json ladders');
    else {
      if (entry.pattern !== fm.pattern) issues.push(`pattern ${fm.pattern} != roadmap ${entry.pattern}`);
      if (entry.level !== fm.level) issues.push(`level ${fm.level} != roadmap ${entry.level}`);
      if (entry.source.url !== fm.source.url) issues.push('source.url differs from roadmap');
      if (entry.source.difficulty !== fm.source.difficulty) issues.push('source.difficulty differs from roadmap');
    }
    if (!tests) {
      if (fm.verified !== true) issues.push('verified must be true');
      if (issues.length) failed++;
      rows.push({ id: `ladder/${fm.id}`, tests: 'md-only', perfMs: '-', brute: '-', issues });
      continue;
    }
    // The 16 original cards (Big-O, Hash map) keep the strict rule: perf case required above level 0, at least 6/8 cases.
    // Newer drills are new-format cards with a handful of cases and no perf.
    const legacy = LEGACY_PERF_LADDER.has(fm.id);
    const minTests = legacy || tests.cases.some((c) => c.perf) ? (fm.level === 0 ? 6 : 8) : 3;
    if (tests.cases.length < minTests) issues.push(`tests: ${tests.cases.length} < ${minTests}`);
    if (legacy && fm.level > 0 && !tests.cases.some((c) => c.perf)) issues.push('tests: no perf case');
    if (tests.cases.some((c) => c.perf && !c.timeLimitMs)) issues.push('tests: perf case without timeLimitMs');
    if (!tests.cases.some((c) => c.example)) issues.push('tests: no example cases');
    const names = tests.cases.map((c) => c.name);
    if (new Set(names).size !== names.length) issues.push('tests: duplicate case names');
    const exportName = fm.function ?? fm.class;
    if ((tests.function ?? tests.class) !== exportName) issues.push('tests.json name != frontmatter');
    const starter = await import(pathToFileURL(path.join(base, 'starter.js')).href);
    if (typeof starter[exportName] !== 'function') issues.push(`starter.js does not export ${exportName}`);
    const solution = await import(pathToFileURL(path.join(base, 'solution.js')).href);
    const report = runTests(solution, tests);
    const allPass = report.passed === report.total;
    for (const c of report.cases.filter((x) => !x.ok)) issues.push(`FAIL ${c.name}: ${c.error}`);
    if (fixVerified && fm.verified !== allPass) {
      await writeFile(mdPath, md.replace(/^verified: (true|false)$/m, `verified: ${allPass}`));
      fm.verified = allPass;
    }
    if (fm.verified !== allPass) issues.push(`verified: ${fm.verified} but tests ${allPass ? 'pass' : 'fail'}`);
    if (issues.length) failed++;
    const perfMs = report.cases.filter((c) => c.perf).map((c) => c.ms).join(', ') || '-';
    rows.push({ id: `ladder/${fm.id}`, tests: `${report.passed}/${report.total}`, perfMs, brute: '-', issues });
  }

  // theory conspectuses: frontmatter must match the pattern graph; links must resolve
  const theoryDir = path.join(CONTENT, 'theory');
  const planIds = new Set(planned.keys());
  for (const file of (await readdir(theoryDir)).filter((f) => f.endsWith('.md')).sort()) {
    const text = await readFile(path.join(theoryDir, file), 'utf8');
    const fm = YAML.parse(text.match(/^---\n([\s\S]*?)\n---\n/)[1]);
    const node = roadmap.patterns.find((p) => p.id === fm.id);
    const issues = [];
    if (!node) issues.push(`unknown pattern ${fm.id}`);
    else {
      if (`${fm.id}.md` !== file) issues.push('file name != id');
      if (node.week !== fm.week) issues.push(`week ${fm.week} != graph ${node.week}`);
      if ([...fm.prerequisites].sort().join() !== [...node.prerequisites].sort().join()) issues.push('prerequisites differ from graph');
      const unlocks = roadmap.patterns.filter((p) => p.prerequisites.includes(fm.id)).map((p) => p.id);
      if ([...fm.unlocks].sort().join() !== unlocks.sort().join()) issues.push(`unlocks should be [${unlocks}]`);
    }
    for (const id of fm.anchor_problems) if (!planIds.has(id)) issues.push(`anchor ${id} not in roadmap`);
    if (fm.anchor_problems.length < 2 || fm.anchor_problems.length > 3) issues.push('anchor_problems: expected 2-3');
    for (const [, rel] of text.matchAll(/\]\((\.\.\/[^)]+)\)/g)) {
      try { await readFile(path.resolve(theoryDir, rel)); } catch { issues.push(`broken link ${rel}`); }
    }
    for (const h of ['## Как узнать по условию', '## Шаблоны кода на JS', '## Сложность', '## Частые ошибки', '## Опорные задачи', '## Теория из плана']) {
      if (!text.includes(h)) issues.push(`missing section ${h}`);
    }
    if (issues.length) failed++;
    rows.push({ id: `theory/${file}`, tests: '-', perfMs: '-', brute: '-', issues });
  }

  for (const r of rows) {
    console.log(`${r.issues.length ? '✗' : '✓'} ${r.id}  tests ${r.tests}  perf ${r.perfMs} ms  brute: ${r.brute}`);
    for (const i of r.issues) console.log(`    - ${i}`);
  }
  console.log(`\n${rows.length - failed}/${rows.length} items clean`);
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
