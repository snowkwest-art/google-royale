import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useGoKeys, useHotkey } from './hooks';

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

function GoProbe({ onT }: { onT: () => void }) {
  useGoKeys({ t: onT });
  return <input aria-label="поле" />;
}

describe('useGoKeys', () => {
  it('runs a target on g then its letter, and only then', () => {
    const onT = vi.fn();
    render(<GoProbe onT={onT} />);
    fireEvent.keyDown(window, { key: 't' });
    expect(onT).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 't' });
    expect(onT).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 't' }); // the sequence is spent
    expect(onT).toHaveBeenCalledTimes(1);
  });

  it('ignores g typed into a field', () => {
    const onT = vi.fn();
    render(<GoProbe onT={onT} />);
    fireEvent.keyDown(screen.getByLabelText('поле'), { key: 'g' });
    fireEvent.keyDown(window, { key: 't' });
    expect(onT).not.toHaveBeenCalled();
  });
});
