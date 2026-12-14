import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};
const solution = () => screen.getByRole('region', { name: 'Решение' });
const outcome = () => screen.getByRole('region', { name: 'Попытка' });

describe('SdCardPage', () => {
  it('shows the task at once and keeps the solution with its diagrams behind the lock', async () => {
    await open('/sd/w00-d1', 'Modal Dialog');
    expect(screen.getByText('W0 · 14.12–23.12 · обязательная')).toBeInTheDocument();
    const task = screen.getByRole('region', { name: 'Задача' });
    expect(within(task).getByRole('heading', { name: 'Prompt' })).toBeInTheDocument();
    expect(within(solution()).queryByRole('heading', { name: 'Архитектура' })).not.toBeInTheDocument();
    expect(within(solution()).getByText(/Сначала 30 минут вслух/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Решение · скрыто' })).toBeInTheDocument();

    await userEvent.click(within(solution()).getByRole('button', { name: 'Показать решение' }));
    expect(within(solution()).getByRole('heading', { name: 'Архитектура' })).toBeInTheDocument();
    const figure = within(solution()).getAllByRole('figure')[0];
    expect(figure).toHaveAttribute('tabindex', '0'); // a wide diagram scrolls: the keyboard must reach it
    expect(within(figure).getByRole('img', { name: /^Схема 1, / })).toBeInTheDocument();
    expect(solution().querySelector('code.language-mermaid')).toBeNull();
    expect(screen.getByRole('button', { name: 'Чек-лист самопроверки' })).toBeInTheDocument();
  });

  it('remembers the open solution and hides it again on request', async () => {
    await open('/sd/w00-d1', 'Modal Dialog');
    fireEvent.keyDown(window, { key: 's' });
    await userEvent.click(within(solution()).getByRole('button', { name: 'Да, показать' }));
    expect(within(solution()).getByRole('heading', { name: 'Архитектура' })).toBeInTheDocument();
    await userEvent.click(within(solution()).getByRole('button', { name: 'Скрыть снова' }));
    expect(within(solution()).queryByRole('heading', { name: 'Архитектура' })).not.toBeInTheDocument();
  });

  it('records an outcome with its own words and undoes it', async () => {
    await open('/sd/w00-d1', 'Modal Dialog');
    await userEvent.click(within(outcome()).getByRole('button', { name: 'С пробелами' }));
    expect(within(outcome()).getByText('с пробелами', { selector: '.badge' })).toBeInTheDocument();
    expect(within(outcome()).getByRole('listitem')).toHaveTextContent('с пробелами');
    await userEvent.click(within(outcome()).getByRole('button', { name: 'Отменить последнюю отметку' }));
    expect(within(outcome()).getByText('не начата', { selector: '.badge' })).toBeInTheDocument();
  });

  it('links to the algorithm week a card relies on, and walks the plan with j / k across weeks', async () => {
    await open('/sd/w04-d1', 'Search Autocomplete');
    expect(screen.getByRole('link', { name: 'алгоритмы: W7 куча и top-K' })).toHaveAttribute('href', '/weeks/W7');
    // TASK-007: theory chips open the topic page.
    expect(screen.getByRole('link', { name: 'RADIO: каркас ответа' })).toHaveAttribute('href', '/sd/topics/sd-radio');
    const pn = screen.getByRole('navigation', { name: 'Соседние страницы' });
    expect(within(pn).getByRole('link', { name: /w03-d1/ })).toHaveTextContent('→ W3');
    await act(async () => { fireEvent.keyDown(window, { key: 'j' }); });
    expect(await screen.findByRole('heading', { level: 1, name: 'News Feed' })).toBeInTheDocument();
  });

  it('labels an extra card with its group, not a week', async () => {
    await open('/sd/ex-20', 'Proximity Search');
    expect(screen.getByText('доп. · Бэкенд-классика')).toBeInTheDocument();
  });

  it('says so for an unknown id', async () => {
    renderApp('/sd/w99-d1');
    expect(await screen.findByRole('heading', { name: 'Задача system design не найдена' })).toBeInTheDocument();
  });
});
