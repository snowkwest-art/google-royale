import { describe, expect, it } from 'vitest';
import { page } from './router';

describe('page (lazy route loader)', () => {
  it('returns the default export as the route Component', async () => {
    const Comp = () => null;
    await expect(page(async () => ({ default: Comp }))()).resolves.toEqual({ Component: Comp });
  });

  it('throws on a module without a default export, so RouteError shows instead of a blank page', async () => {
    await expect(page(async () => ({}))()).rejects.toThrow(/default export/);
  });
});
