// Lazy loaders: one chunk per card, per theory doc, and (TASK-005) per tests.json and per reference solution.
import type { ProblemCard, TestsFile, TheoryDoc } from './types';

const cardModules = import.meta.glob<ProblemCard>('../../../content/problems/*/problem.md', {
  query: '?card',
  import: 'default',
});
const ladderModules = import.meta.glob<ProblemCard>('../../../content/ladder/*/problem.md', {
  query: '?card',
  import: 'default',
});
const theoryModules = import.meta.glob<TheoryDoc>('../../../content/theory/*.md', {
  query: '?theory',
  import: 'default',
});
// ADR-011: tests.json comes raw (with $gen generators, expanded inside the worker): a perf case after resolve() is hundreds of KB.
const testsModules = import.meta.glob<TestsFile>('../../../content/{problems,ladder}/*/tests.json', { import: 'default' });
// The reference solution answers own cases that have no expected value.
const referenceModules = import.meta.glob<string>('../../../content/{problems,ladder}/*/solution.js', {
  query: '?raw',
  import: 'default',
});

function byId<T>(mods: Record<string, () => Promise<T>>, idOf: (p: string) => string | undefined) {
  const map = new Map<string, () => Promise<T>>();
  for (const [p, load] of Object.entries(mods)) {
    const id = idOf(p);
    if (id) map.set(id, load);
  }
  return map;
}

/** problems/w01-01-pair-… -> w01-01; ladder/big-o-l0-1-min-max-sum -> big-o-l0-1 (the shortest prefix ending in -l<level>-<order>). */
const cardIdOf = (p: string) =>
  p.match(/problems\/((?:w\d{2}|pool)-\d{2})-/)?.[1] ?? p.match(/ladder\/(.+?-l\d-\d+)-/)?.[1];

/** The starter code of a card is read-only for the whole app: only the content author changes it (D5). */
const frozen = <T extends object>(load: () => Promise<T>) => async (): Promise<Readonly<T>> => Object.freeze(await load());

export const cardLoaders = new Map(
  [...byId({ ...cardModules, ...ladderModules }, cardIdOf)].map(([id, load]) => [id, frozen(load)] as const),
);
export const theoryLoaders = byId(theoryModules, (p) => p.match(/theory\/([a-z0-9-]+)\.md$/)?.[1]);
export const testsLoaders = byId(testsModules, cardIdOf);
export const referenceLoaders = byId(referenceModules, cardIdOf);
