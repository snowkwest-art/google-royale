import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CodeView } from './CodeView';

afterEach(() => vi.resetModules());

describe('CodeView', () => {
  it('exposes the label as a named region, which a bare <pre> cannot carry', async () => {
    render(<CodeView code="let a = 1;" label="Код решения (только чтение)" />);
    const region = screen.getByRole('region', { name: 'Код решения (только чтение)' });
    expect(region.tagName).toBe('PRE');
    expect(region).toHaveAttribute('tabindex', '0');
    await waitFor(() => expect(region.querySelector('.hl-keyword')).not.toBeNull());
  });

  it('highlights once the parser has loaded', async () => {
    render(<CodeView code="const a = 1;" label="x" />);
    await waitFor(() => expect(screen.getByRole('region', { name: 'x' }).querySelector('.hl-keyword')).toHaveTextContent('const'));
  });
});

describe('CodeView when the highlighter chunk fails to load', () => {
  it('keeps the plain text readable and raises no unhandled rejection', async () => {
    vi.doMock('./editor/highlight', () => { throw new Error('chunk 404'); });
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    const { CodeView: Fresh } = await import('./CodeView');
    render(<Fresh code="const a = 1;" label="y" />);
    await new Promise((r) => setTimeout(r, 50));
    process.off('unhandledRejection', unhandled);
    vi.doUnmock('./editor/highlight');
    expect(screen.getByRole('region', { name: 'y' })).toHaveTextContent('const a = 1;');
    expect(unhandled).not.toHaveBeenCalled();
  });
});
