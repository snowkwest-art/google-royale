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

function PageWithTimer({ onGo, onTimer }: { onGo: () => void; onTimer: () => void }) {
  useHotkey('t', onTimer); // a page shortcut registers before the layout's go keys (child effects run first)
  return <GoProbe onT={onGo} />;
}

describe('useGoKeys with a page shortcut on the same letter', () => {
  it('g t goes, a lone t stays the page shortcut', () => {
    const onGo = vi.fn();
    const onTimer = vi.fn();
    render(<PageWithTimer onGo={onGo} onTimer={onTimer} />);
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 't' });
    expect(onGo).toHaveBeenCalledTimes(1);
    expect(onTimer).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 't' });
    expect(onTimer).toHaveBeenCalledTimes(1);
  });

  it('a key after g that is not a go key still reaches the page: g j = j', () => {
    const onJ = vi.fn();
    function PageWithJ() {
      useHotkey('j', onJ);
      return <GoProbe onT={vi.fn()} />;
    }
    render(<PageWithJ />);
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'j' });
    expect(onJ).toHaveBeenCalledTimes(1);
  });
});
