// The same guarantee as `npm run verify`, but through the code the site runs: for every card with tests.json
// the reference solution is accepted and the starter code is not.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { TestsFile } from '../../../../content/types';
import { stripImports } from './execute';
import { run } from './testkit';
import { verdictOf } from './verdict';

const CONTENT = path.resolve(__dirname, '../../../../../../content');
const cards = ['problems', 'ladder'].flatMap((folder) =>
  readdirSync(path.join(CONTENT, folder))
    .filter((d) => existsSync(path.join(CONTENT, folder, d, 'tests.json')))
    .map((d) => ({ dir: d, base: path.join(CONTENT, folder, d) })),
);

describe('parity with tools/verify (every card with tests.json)', () => {
  it('finds all of them', () => {
    expect(cards.length).toBeGreaterThanOrEqual(132);
  });

  it.each(cards)('$dir: the solution is accepted, the starter is not', async ({ base }) => {
    const tests = JSON.parse(readFileSync(path.join(base, 'tests.json'), 'utf8')) as TestsFile;
    const solution = stripImports(readFileSync(path.join(base, 'solution.js'), 'utf8'));
    const starter = readFileSync(path.join(base, 'starter.js'), 'utf8');

    const good = await run(solution, tests, 'submit');
    expect(good.loadError).toBeNull();
    expect(good.entries.filter((e) => !e.ok).map((e) => `${e.name}: ${e.error}`)).toEqual([]);
    expect(verdictOf(good.entries)).toBe('accepted');

    const bad = await run(starter, tests, 'submit');
    expect(verdictOf(bad.entries)).not.toBe('accepted');
  }, 60_000);
});
