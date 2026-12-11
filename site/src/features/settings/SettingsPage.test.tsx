import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setOutcome } from '../../progress/actions';
import { exportProgress } from '../../progress/io';
import { emptyProgress, statusOf } from '../../progress/schema';
import { progressActions, progressStore } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

const clock = { now: new Date('2027-01-04T09:00:00.000Z'), today: '2027-01-04' };
const file = (text: string) => new File([text], 'p.json', { type: 'application/json' });
const fileInput = () => screen.getByLabelText('Файл прогресса');

describe('SettingsPage', () => {
  it('rejects a broken file and keeps current data', async () => {
    progressActions.setOutcome('w01-01', 'hint', 'solo');
    renderApp('/settings');
    await userEvent.upload(await screen.findByLabelText('Файл прогресса'), file('not json'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Это не JSON-файл.');
    expect(statusOf(progressStore.getState().progress, 'w01-01')).toBe('hint');
  });

  it('says so when the file cannot be read', async () => {
    renderApp('/settings');
    const unreadable = Object.assign(file('{}'), { text: () => Promise.reject(new DOMException('gone', 'NotReadableError')) });
    await userEvent.upload(await screen.findByLabelText('Файл прогресса'), unreadable);
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось прочитать файл.');
  });

  it('previews an import and replaces progress on confirm', async () => {
    const incoming = setOutcome(emptyProgress(clock.now), 'w02-01', 'clean', 'solo', clock);
    renderApp('/settings');
    await screen.findByRole('heading', { name: 'Настройки' });
    await userEvent.upload(fileInput(), file(exportProgress(incoming).json));
    expect(await screen.findByText(/В файле отметки по 1 задача/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Заменить' }));
    expect(statusOf(progressStore.getState().progress, 'w02-01')).toBe('clean');
    expect(screen.getByRole('status')).toHaveTextContent('Прогресс загружен.');
  });

  it('keeps system design progress on import and counts it apart (TASK-005)', async () => {
    const withPlan = setOutcome(emptyProgress(clock.now), 'w02-01', 'clean', 'solo', clock);
    const incoming = setOutcome(withPlan, 'w06-d1', 'hint', null, clock);
    renderApp('/settings');
    await screen.findByRole('heading', { name: 'Настройки' });
    await userEvent.upload(fileInput(), file(exportProgress(incoming).json));
    await userEvent.click(await screen.findByRole('button', { name: 'Заменить' }));
    expect(statusOf(progressStore.getState().progress, 'w06-d1')).toBe('hint');
    expect(screen.getByText(/Отметки по 1 задача и 1 карточке system design/)).toBeInTheDocument();
  });

  it('resets only after typing the confirmation word', async () => {
    progressActions.setOutcome('w01-01', 'hint', 'solo');
    renderApp('/settings');
    const button = await screen.findByRole('button', { name: 'Сбросить прогресс' });
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/введите «сбросить»/), 'сбросить');
    await userEvent.click(button);
    expect(progressStore.getState().progress.problems).toEqual({});
  });
});
