import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SectionToc } from './SectionToc';

const items = [{ id: 'sec-a', title: 'A' }];

function renderWithTarget() {
  render(
    <>
      <section id="sec-a" />
      <SectionToc items={items} />
    </>,
  );
}

describe('SectionToc', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
  });

  it('scrolls smoothly by default', () => {
    renderWithTarget();
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('jumps without animation when the user asks for reduced motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(prefers-reduced-motion: reduce)' }));
    renderWithTarget();
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });
});
