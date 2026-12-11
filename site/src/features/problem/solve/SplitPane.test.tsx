import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SplitPane, clampRatio } from './SplitPane';

const setup = (orientation: 'horizontal' | 'vertical' = 'horizontal', ratio = 0.42) => {
  const onRatio = vi.fn();
  const onReset = vi.fn();
  render(
    <SplitPane orientation={orientation} ratio={ratio} min={0.25} max={0.7} onRatio={onRatio} onReset={onReset} label="Ширина условия"
      first={<p>левая</p>} second={<p>правая</p>} />,
  );
  return { onRatio, onReset, bar: screen.getByRole('separator', { name: 'Ширина условия' }) };
};

describe('clampRatio', () => {
  it('keeps the share inside the limits', () => {
    expect(clampRatio(0.1, 0.25, 0.7)).toBe(0.25);
    expect(clampRatio(0.9, 0.25, 0.7)).toBe(0.7);
    expect(clampRatio(0.5, 0.25, 0.7)).toBe(0.5);
  });
});

describe('SplitPane', () => {
  it('renders both panes and an accessible separator', () => {
    const { bar } = setup();
    expect(screen.getByText('левая')).toBeInTheDocument();
    expect(screen.getByText('правая')).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-orientation', 'vertical'); // side-by-side panes: the line between them is vertical
    expect(bar).toHaveAttribute('aria-valuenow', '42');
    expect(bar).toHaveAttribute('tabindex', '0');
  });

  it('moves by 2 % with the arrow keys that match the orientation', () => {
    const { bar, onRatio } = setup();
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onRatio).toHaveBeenLastCalledWith(0.44);
    fireEvent.keyDown(bar, { key: 'ArrowLeft' });
    expect(onRatio).toHaveBeenLastCalledWith(0.4);
    fireEvent.keyDown(bar, { key: 'ArrowDown' }); // not this orientation
    expect(onRatio).toHaveBeenCalledTimes(2);
  });

  it('uses Up and Down when the panes are stacked', () => {
    const { bar, onRatio } = setup('vertical');
    expect(bar).toHaveAttribute('aria-orientation', 'horizontal');
    fireEvent.keyDown(bar, { key: 'ArrowDown' });
    expect(onRatio).toHaveBeenLastCalledWith(0.44);
  });

  it('jumps to the limits with Home and End and never leaves them', () => {
    const { bar, onRatio } = setup('horizontal', 0.69);
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onRatio).toHaveBeenLastCalledWith(0.7);
    fireEvent.keyDown(bar, { key: 'Home' });
    expect(onRatio).toHaveBeenLastCalledWith(0.25);
    fireEvent.keyDown(bar, { key: 'End' });
    expect(onRatio).toHaveBeenLastCalledWith(0.7);
  });

  it('resets on a double click', () => {
    const { bar, onReset } = setup();
    fireEvent.doubleClick(bar);
    expect(onReset).toHaveBeenCalled();
  });

  describe('minimum width of the second pane in pixels', () => {
    const setupPx = (ratio: number, width = 1000) => {
      const onRatio = vi.fn();
      const { container } = render(
        <SplitPane orientation="horizontal" ratio={ratio} min={0.25} max={0.7} minSecondPx={560} onRatio={onRatio} onReset={vi.fn()}
          label="Ширина условия" first={<p>левая</p>} second={<p>правая</p>} />,
      );
      const root = container.firstElementChild as HTMLElement;
      vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width, height: 800, right: width, bottom: 800, x: 0, y: 0, toJSON: () => ({}) });
      return { onRatio, root, bar: screen.getByRole('separator', { name: 'Ширина условия' }) };
    };

    it('End stops where the second pane would get narrower than its minimum', () => {
      const { bar, onRatio } = setupPx(0.42);
      fireEvent.keyDown(bar, { key: 'End' });
      expect(onRatio).toHaveBeenLastCalledWith(0.43); // 1 - (560 + 6) / 1000, rounded down to whole percent
    });

    it('arrows do not push past the pixel limit', () => {
      const { bar, onRatio } = setupPx(0.43);
      fireEvent.keyDown(bar, { key: 'ArrowRight' });
      expect(onRatio).toHaveBeenLastCalledWith(0.43);
    });

    it('keeps the percent limit when the container is wide enough', () => {
      const { bar, onRatio } = setupPx(0.42, 3000);
      fireEvent.keyDown(bar, { key: 'End' });
      expect(onRatio).toHaveBeenLastCalledWith(0.7);
    });

    it('the grid never lets a stored share squeeze the second pane below its minimum', () => {
      const { root } = setupPx(0.7);
      expect(root.style.gridTemplateColumns).toContain('560px');
    });
  });
});

describe('SplitPane effective limit (m14)', () => {
  const rect = (width: number) =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width, height: 600, top: 0, left: 0, right: width, bottom: 600, x: 0, y: 0, toJSON() {} });
  const narrow = (ratio: number, width = 1000) => {
    rect(width);
    const onRatio = vi.fn();
    render(
      <SplitPane orientation="horizontal" ratio={ratio} min={0.25} max={0.7} minSecondPx={560} onRatio={onRatio} onReset={vi.fn()} label="Ширина условия"
        first={<p>левая</p>} second={<p>правая</p>} />,
    );
    return { onRatio, bar: screen.getByRole('separator', { name: 'Ширина условия' }) };
  };
  // 1000 px, a 6 px bar and 560 px for the editor leave 43 % for the statement.

  it('reports the effective maximum and the clamped value, not the stored ones', () => {
    const { bar } = narrow(0.6);
    expect(bar).toHaveAttribute('aria-valuemax', '43');
    expect(bar).toHaveAttribute('aria-valuenow', '43');
    expect(bar).toHaveAttribute('aria-valuemin', '25');
  });

  it('ArrowLeft from above the limit steps from where the pane really is', () => {
    const { bar, onRatio } = narrow(0.6);
    fireEvent.keyDown(bar, { key: 'ArrowLeft' });
    expect(onRatio).toHaveBeenLastCalledWith(0.41);
  });

  it('ArrowRight at or above the limit never moves the other way', () => {
    const { bar, onRatio } = narrow(0.6);
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onRatio.mock.calls.every(([r]) => r >= 0.43)).toBe(true);
  });

  it('follows a resize', async () => {
    const spy = rect(1000);
    let fire: () => void = () => {};
    vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { fire = cb; } observe() {} disconnect() {} unobserve() {} });
    render(
      <SplitPane orientation="horizontal" ratio={0.6} min={0.25} max={0.7} minSecondPx={560} onRatio={vi.fn()} onReset={vi.fn()} label="Ширина условия"
        first={<p>левая</p>} second={<p>правая</p>} />,
    );
    const bar = screen.getByRole('separator', { name: 'Ширина условия' });
    expect(bar).toHaveAttribute('aria-valuemax', '43');
    spy.mockReturnValue({ width: 1600 } as DOMRect);
    act(() => fire());
    expect(bar).toHaveAttribute('aria-valuemax', '64');
    vi.unstubAllGlobals();
  });
});
afterEach(() => vi.restoreAllMocks());
