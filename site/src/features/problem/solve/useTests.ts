import { useEffect, useState } from 'react';
import { testsLoaders } from '../../../content/loaders';
import type { TestsFile } from '../../../content/types';

/** The card's tests.json (a small lazy chunk); null until loaded. */
export function useTests(id: string): TestsFile | null {
  const [tests, setTests] = useState<TestsFile | null>(null);
  useEffect(() => {
    let alive = true;
    void testsLoaders.get(id)?.().then((t) => {
      if (alive) setTests(t);
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return tests;
}
