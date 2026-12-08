import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

describe('CheckpointPage', () => {
  it('counts attempted problems and leaves other auto metrics pending', async () => {
    renderApp('/checkpoints/KT1');
    expect(await screen.findByRole('heading', { level: 1, name: 'КТ 1 — фундамент' })).toBeInTheDocument();
    expect(screen.getByText('пока 0 из 15')).toBeInTheDocument();
    expect(screen.getAllByText('будет посчитано позже').length).toBeGreaterThan(0);
    expect(screen.getByText(/W5 становится повторной неделей/)).toBeInTheDocument();
  });

  it('ticks a manual criterion and stores it', async () => {
    renderApp('/checkpoints/start');
    const box = await screen.findByRole('checkbox', { name: 'трекер создан' }); // named by the criterion
    await userEvent.click(box);
    expect(box).toBeChecked();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"start.tracker":true');
  });

  it('says so for an unknown checkpoint', async () => {
    renderApp('/checkpoints/KT9');
    expect(await screen.findByRole('heading', { name: 'Контрольная точка не найдена' })).toBeInTheDocument();
  });
});
