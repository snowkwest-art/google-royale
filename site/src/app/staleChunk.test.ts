import { describe, expect, it } from 'vitest';
import { isChunkLoadError } from './staleChunk';

describe('isChunkLoadError', () => {
  it.each([
    ['Chromium', 'Failed to fetch dynamically imported module: https://x.github.io/repo/assets/Page-abc.js'],
    ['Firefox', 'error loading dynamically imported module: https://x.github.io/repo/assets/Page-abc.js'],
    ['WebKit', 'Importing a module script failed.'],
  ])('recognises a missing chunk in %s', (_engine, message) => {
    expect(isChunkLoadError(new TypeError(message))).toBe(true);
  });

  it('leaves other errors to the generic message', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false); // not an Error
  });
});
