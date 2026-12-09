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

  it('says so for an unknown week', async () => {
    renderApp('/weeks/W99');
    expect(await screen.findByRole('heading', { name: 'Неделя не найдена' })).toBeInTheDocument();
  });
});
