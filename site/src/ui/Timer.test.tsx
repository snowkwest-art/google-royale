import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Timer } from './Timer';

const time = () => screen.getByRole('timer', { name: 'Осталось времени' }).textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('Timer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('counts down, pauses, resumes and reports the end', () => {
    render(<Timer minutes={1} />);
    expect(time()).toBe('01:00');
    expect(screen.getByRole('status')).toBeEmptyDOMElement(); // the live region exists before it speaks
    fireEvent.click(screen.getByRole('button', { name: 'Старт' }));
    advance(30_000);
    expect(time()).toBe('00:30');
    fireEvent.click(screen.getByRole('button', { name: 'Пауза' }));
    advance(30_000);
    expect(time()).toBe('00:30');
    fireEvent.click(screen.getByRole('button', { name: 'Старт' }));
    advance(31_000);
    expect(time()).toBe('00:00');
    expect(screen.getByRole('status')).toHaveTextContent('Время вышло');
  });

  it('resets to the full time', () => {
    render(<Timer minutes={2} />);
    fireEvent.click(screen.getByRole('button', { name: 'Старт' }));
    advance(5_000);
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(time()).toBe('02:00');
  });

  it('toggles with the t key when enabled', () => {
    render(<Timer minutes={1} hotkey />);
    fireEvent.keyDown(window, { key: 't' });
    advance(10_000);
    expect(time()).toBe('00:50');
  });
});
