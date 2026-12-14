// «База»: fundamentals outside the plan (networking, testing, …). Its own index and one chunk per topic.
// Imported only by features/base (ESLint zone), so it never reaches the initial bundle.
import { use } from 'react';
import index from 'virtual:base-index';
import { cached } from './hooks';
import type { BaseDoc, BaseIndexItem } from './types';

export const baseItems: BaseIndexItem[] = index;
export const baseById = new Map(baseItems.map((i) => [i.id, i]));

const docModules = import.meta.glob<BaseDoc>('../../../content/base/*.md', { query: '?base', import: 'default' });
const baseLoaders = new Map(
  Object.entries(docModules).flatMap(([p, load]) => {
    const id = /base\/([a-z0-9-]+)\.md$/.exec(p)?.[1];
    return id ? [[id, load] as const] : [];
  }),
);

/** The compiled topic, or null when there is none. Suspends while its chunk loads. */
export function useBaseDoc(id: string): BaseDoc | null {
  const load = baseLoaders.get(id);
  return load ? use(cached(`base:${id}`, load)) : null;
}
