import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

describe('WeekPage', () => {
  it('shows days with the holiday, problems and resources of W1', async () => {
    renderApp('/weeks/W1');
    expect(await screen.findByRole('heading', { level: 1, name: /^W1 · / })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ср, 6 января · праздник' })).toBeInTheDocument();
    const days = screen.getByRole('region', { name: 'По дням' });
    expect(within(days).getAllByText(/^w01-0\d$/)).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Разминка' })).toBeInTheDocument();
    expect(screen.getByText('Не входит в счёт задач плана.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Хэш-таблицы' })).toHaveAttribute('href', '/patterns/hash-map');
    const neighbours = screen.getByRole('navigation', { name: 'Соседние страницы' });
    expect(within(neighbours).getByRole('link', { name: /^W0/ })).toHaveAttribute('rel', 'prev');
    expect(within(neighbours).getByRole('link', { name: /^W2/ })).toHaveAttribute('rel', 'next');
  });

  it('shows day rules for a resolve-only week', async () => {
    renderApp('/weeks/W15');
    expect(await screen.findByText(/смешанный прогон/)).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText('Пн')).toBeInTheDocument();
  });

  it('lists the ladder steps of a day under its plan problems as extras (TASK-003)', async () => {
    renderApp('/weeks/W2');
    await screen.findByRole('heading', { level: 1, name: /^W2 · / });
    expect(screen.getByText('доп. 0/20')).toBeInTheDocument();
    const mon = screen.getByRole('heading', { name: 'пн, 11 января' }).closest('li')!;
    expect(within(mon).getByRole('link', { name: /^Главная: / })).toHaveAttribute('href', '/problems/w02-01');
    const extras = within(mon).getByRole('region', { name: /^Дополнительно · 3 · ~30 мин$/ });
    expect(within(extras).getAllByText('доп.')).toHaveLength(3);
    expect(within(extras).getAllByText(/^Разогрев · /)).toHaveLength(3);
  });

  it('has no extras in a week without ladder steps', async () => {
    renderApp('/weeks/W11'); // phase 3 has no ladders (TASK-004, Q1)
    await screen.findByRole('heading', { level: 1, name: /^W11 · / });
    expect(screen.queryByRole('region', { name: /^Дополнительно/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/^доп\. /)).not.toBeInTheDocument();
  });

  it('says so for an unknown week', async () => {
    renderApp('/weeks/W99');
    expect(await screen.findByRole('heading', { name: 'Неделя не найдена' })).toBeInTheDocument();
  });
});
