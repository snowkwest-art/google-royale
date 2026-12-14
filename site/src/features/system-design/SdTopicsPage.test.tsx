import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { sdTopicsReady } from '../../content/sd';
import { renderApp } from '../../test/renderApp';

describe('SdTopicsPage (TASK-007)', () => {
  it('lists the 23 topics by theory week with their state, and counts the conspectuses', async () => {
    renderApp('/sd/topics');
    expect(await screen.findByRole('heading', { level: 1, name: 'Теория system design' })).toBeInTheDocument();
    expect(screen.getByText(`Конспектов: ${sdTopicsReady} из 23`)).toBeInTheDocument();
    const w0 = screen.getByRole('region', { name: /^W0 · / });
    expect(within(w0).getByRole('link', { name: 'RADIO: каркас ответа' })).toHaveAttribute('href', '/sd/topics/sd-radio');
    for (let n = 0; n <= 5; n++) expect(screen.getByRole('region', { name: new RegExp(`^W${n} · `) })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /^W6 · / })).not.toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/sd/topics/'))).toHaveLength(23);
  });
});
