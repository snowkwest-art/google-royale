import { describe, expect, it } from 'vitest';
import { problems } from './index';
import { cardLoaders, referenceLoaders, testsLoaders } from './loaders';

const withTests = problems.filter((p) => p.hasTests).map((p) => p.id);

describe('testsLoaders / referenceLoaders', () => {
  it('have a loader for exactly the cards the index marks hasTests', () => {
    expect(withTests.length).toBeGreaterThanOrEqual(132);
    expect([...testsLoaders.keys()].sort()).toEqual([...withTests].sort());
    expect([...referenceLoaders.keys()].sort()).toEqual([...withTests].sort());
  });

  it('load raw tests.json (generators are not expanded) and the reference source', async () => {
    const tests = await testsLoaders.get('w01-01')!();
    expect(tests).toMatchObject({ function: 'pairWithTargetSum' });
    expect(JSON.stringify(tests)).toContain('"$gen"');
    expect(await referenceLoaders.get('w01-01')!()).toContain('export function pairWithTargetSum');
  });

  it('find ladder cards by their short id', () => {
    expect(testsLoaders.has('hash-map-l1-1')).toBe(true);
  });
});

describe('cardLoaders', () => {
  it('hand out a frozen card: nothing can overwrite the starter code (D5)', async () => {
    const card = await cardLoaders.get('w01-01')!();
    expect(Object.isFrozen(card)).toBe(true);
    expect(card.starter).toContain('pairWithTargetSum');
    expect(() => {
      (card as { starter: string | null }).starter = 'changed';
    }).toThrow(TypeError);
  });
});
