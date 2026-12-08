import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useHotkey } from './hooks';

function Probe({ onJ }: { onJ: () => void }) {
  useHotkey('j', onJ);
  return <input aria-label="поиск" />;
}

describe('useHotkey', () => {
  it('fires on the key', () => {
    const onJ = vi.fn();
    render(<Probe onJ={onJ} />);
    fireEvent.keyDown(window, { key: 'j' });
    expect(onJ).toHaveBeenCalledTimes(1);
  });

  it('ignores typing in fields and modifier combos', () => {
    const onJ = vi.fn();
    render(<Probe onJ={onJ} />);
    fireEvent.keyDown(screen.getByLabelText('поиск'), { key: 'j' });
    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'k' });
    expect(onJ).not.toHaveBeenCalled();
  });
});
