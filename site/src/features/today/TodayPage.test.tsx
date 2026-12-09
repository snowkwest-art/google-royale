import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/renderApp';

/** Fake only Date, so lazy chunks and promises still resolve. 09:00 UTC = 10:00 in Warsaw. */
function at(day: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${day}T09:00:00Z`));
}

describe('TodayPage', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the week and the problem of the day', async () => {
    at('2027-01-04');
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /^W1 · / })).toBeInTheDocument();
    const tasks = screen.getByRole('region', { name: 'Задачи на сегодня' });
    expect(tasks).toHaveTextContent('Pair With Target Sum');
    expect(screen.getByRole('region', { name: 'Ближайшая КТ' })).toHaveTextContent('КТ 1');
  });

  it('opens the first untried problem of the day with Enter', async () => {
    at('2027-01-04');
    const { router } = renderApp('/');
    const tasks = await screen.findByRole('region', { name: 'Задачи на сегодня' });
    expect(within(tasks).getByRole('link', { name: 'Открыть задачу' })).toHaveAttribute('aria-keyshortcuts', 'Enter');
    fireEvent.keyDown(document.body, { key: 'Enter' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-01'));
  });

  it('ignores Enter on a focused control, so links and buttons keep their own Enter', async () => {
    at('2027-01-04');
    const { router } = renderApp('/');
    await screen.findByRole('region', { name: 'Задачи на сегодня' });
    fireEvent.keyDown(screen.getByRole('link', { name: 'Сегодня' }), { key: 'Enter' });
    expect(router.state.location.pathname).toBe('/');
  });

  it('on a holiday points to the next workday', async () => {
    at('2027-01-06');
    renderApp('/');
    const tasks = await screen.findByRole('region', { name: 'Задачи на сегодня' });
    expect(tasks).toHaveTextContent('Сегодня задач нет — праздник.');
    expect(tasks).toHaveTextContent('Ближайший рабочий день — чт, 7 января');
    expect(tasks).toHaveTextContent('w01-03');
  });

  it('before the start counts the days', async () => {
    at('2026-12-10');
    renderApp('/');
    expect(await screen.findByText(/План начинается пн, 14 декабря, через 4 дня/)).toBeInTheDocument();
  });

  it('during the winter break shows the next week', async () => {
    at('2026-12-28');
    renderApp('/');
    expect(await screen.findByText(/Перерыв в плане\. Дальше — W1/)).toBeInTheDocument();
  });

  it('after the plan offers the pool', async () => {
    at('2027-05-03');
    renderApp('/');
    expect(await screen.findByRole('link', { name: 'задачи из пула' })).toBeInTheDocument();
  });
});
