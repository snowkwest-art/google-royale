import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { codeStore } from '../../../progress/codeStore';
import { renderApp } from '../../../test/renderApp';

const open = async () => {
  renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
  const panel = await screen.findByRole('region', { name: 'Тесты' });
  // The examples come from the lazy tests.json chunk: on a slow runner they land after the panel itself.
  await within(panel).findByRole('button', { name: 'example-basic' });
  return panel;
};
const field = (name: string) => screen.getByRole('textbox', { name });
// userEvent.type treats [ and { as key descriptors; the fields hold JSON, so set the value directly.
const fill = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });

describe('TestsPanel: cases tab', () => {
  it('lists the card examples first, read-only', async () => {
    const panel = await open();
    const chips = within(panel).getAllByRole('button', { name: /^(example|Мой)/ });
    expect(chips.map((c) => c.textContent)).toEqual(['example-basic', 'example-equal-values', 'example-two-items']);
    expect(field('Аргумент nums')).toHaveValue('[8,3,14,6]');
    expect(field('Аргумент nums')).toHaveAttribute('readonly');
  });

  it('adds an own case, one field per parameter, and saves it only when the JSON is valid', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: '+ Кейс' }));
    expect(within(panel).getByRole('button', { name: 'Мой 1' })).toBeInTheDocument();
    fill('Аргумент nums', '[1,2,3]');
    expect(await screen.findByText('Пусто. Введите значение в формате JSON.')).toBeInTheDocument(); // target is empty
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
    fill('Аргумент target', '5');
    expect(codeStore.getState().code.problems['w01-01'].custom).toEqual([{ name: 'Мой 1', args: [[1, 2, 3], 5] }]);
  });

  it('shows broken JSON in the field it belongs to', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,');
    expect(field('Аргумент nums')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getAllByText(/Не JSON/).length).toBeGreaterThan(0);
  });

  it('copies an example into own cases', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: 'Скопировать пример в свои' }));
    expect(within(panel).getByRole('button', { name: 'Мой 1' })).toBeInTheDocument();
    expect(field('Аргумент nums')).toHaveValue('[8,3,14,6]');
    expect(field('Аргумент nums')).not.toHaveAttribute('readonly');
    expect(codeStore.getState().code.problems['w01-01'].custom[0]).toMatchObject({ name: 'Мой 1', args: [[8, 3, 14, 6], 9], expected: [1, 3] });
  });

  it('deletes an own case and the record disappears with the last one', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1]');
    fill('Аргумент target', '1');
    await userEvent.click(within(panel).getByRole('button', { name: 'Удалить' }));
    expect(within(panel).queryByRole('button', { name: 'Мой 1' })).not.toBeInTheDocument();
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
  });

  it('stops at 20 own cases', async () => {
    const panel = await open();
    const add = within(panel).getByRole('button', { name: '+ Кейс' });
    for (let i = 0; i < 20; i++) await userEvent.click(add);
    expect(add).toBeDisabled();
  });

  it('shows what each parameter is for the structure types (here: a plain array)', async () => {
    await open();
    expect(screen.getByText('number[]')).toBeInTheDocument();
  });
});
