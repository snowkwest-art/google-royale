// Suspense-based loading of lazy content chunks. Wrap callers in <Suspense> (Layout does).
import { use } from 'react';
import { cardLoaders, theoryLoaders } from './loaders';
import type { ProblemCard, TheoryDoc } from './types';

const cache = new Map<string, Promise<unknown>>();

/** One promise per key, kept for the session; a failed load is forgotten so the next render retries. */
export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let promise = cache.get(key) as Promise<T> | undefined;
  if (!promise) {
    promise = load().catch((e: unknown) => {
      cache.delete(key); // allow a retry after a failed chunk load
      throw e;
    });
    cache.set(key, promise);
  }
  return promise;
}

/** The compiled card, or null when the problem has no card yet. Suspends while loading. */
export function useProblemCard(id: string): ProblemCard | null {
  const load = cardLoaders.get(id);
  return load ? use(cached(`card:${id}`, load)) : null;
}

/** The compiled theory doc, or null when the pattern has no conspectus yet. Suspends while loading. */
export function useTheory(patternId: string): TheoryDoc | null {
  const load = theoryLoaders.get(patternId);
  return load ? use(cached(`theory:${patternId}`, load)) : null;
}
