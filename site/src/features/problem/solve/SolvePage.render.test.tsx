import { act, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { typeInEditor } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';

// The statement body is rendered through Html, so its render count is the left pane's render count.
const htmlRenders = vi.hoisted(() => ({ n: 0 }));
vi.mock('../../../ui/Html', async (orig) => {
  const real = await orig<typeof import('../../../ui/Html')>();
  return { ...real, Html: (props: Parameters<typeof real.Html>[0]) => { htmlRenders.n += 1; return real.Html(props); } };
});

describe('the left pane while typing (m13)', () => {
  it('does not re-render the statement on a draft change', async () => {
    renderApp('/problems/w01-01/solve');
    await screen.findByRole('textbox', { name: 'Код решения' });
    typeInEditor('export const a = 1;'); // the first edit creates the record
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    const before = htmlRenders.n;
    expect(before).toBeGreaterThan(0);
    for (const text of ['export const a = 12;', 'export const a = 123;', 'export const a = 1234;']) {
      typeInEditor(text);
      await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    }
    expect(htmlRenders.n).toBe(before);
  });
});
