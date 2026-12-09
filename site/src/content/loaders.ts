// Lazy loaders: one chunk per card and per theory doc (compiled by build/content-plugin.ts).
import type { ProblemCard, TheoryDoc } from './types';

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

function byId<T>(mods: Record<string, () => Promise<T>>, idOf: (p: string) => string | undefined) {
  const map = new Map<string, () => Promise<T>>();
  for (const [p, load] of Object.entries(mods)) {
    const id = idOf(p);
    if (id) map.set(id, load);
  }
  return map;
}

export const cardLoaders = new Map([
  ...byId(cardModules, (p) => p.match(/problems\/((?:w\d{2}|pool)-\d{2})-/)?.[1]),
  // big-o-l0-1-min-max-sum -> big-o-l0-1: the shortest prefix ending in -l<level>-<order>
  ...byId(ladderModules, (p) => p.match(/ladder\/(.+?-l\d-\d+)-/)?.[1]),
]);
export const theoryLoaders = byId(theoryModules, (p) => p.match(/theory\/([a-z0-9-]+)\.md$/)?.[1]);
