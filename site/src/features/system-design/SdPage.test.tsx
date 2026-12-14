import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { planProblems } from '../../content';
import { countByStatus } from '../../domain/metrics';
import { statusOf } from '../../progress/schema';
import { progressActions, progressStore } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};
const region = (name: RegExp) => screen.getByRole('region', { name });

describe('SdPage: by weeks', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-02-10T09:00:00Z')); // W6
  });
  afterEach(() => vi.useRealTimers());

  it('gives every week from W0 a mandatory card, theory in W0–W5, and the extra cards in their own block', async () => {
    await open('/sd', 'System design');
    const w0 = region(/^W0 · /);
    expect(within(w0).getByText('RADIO: каркас ответа')).toBeInTheDocument();
    expect(within(w0).getByText('в 24 задачах')).toBeInTheDocument();
    // TASK-007: every topic opens its page; the tag tells whether the conspectus is there.
    const radio = within(w0).getByRole('link', { name: 'RADIO: каркас ответа' });
    expect(radio).toHaveAttribute('href', '/sd/topics/sd-radio');
    expect(within(radio.closest('li')!).getByText('черновик')).toBeInTheDocument();
    expect(within(region(/^W1 · /)).getAllByText('конспект готовится').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /^теория: \d+ из 23 конспектов$/ })).toHaveAttribute('href', '/sd/topics');
    expect(within(w0).getByRole('link', { name: /Modal Dialog/ })).toHaveAttribute('href', '/sd/w00-d1');

    const w6 = region(/^W6 · .* · сейчас$/);
    expect(w6).toHaveAttribute('aria-current', 'step');
    expect(w6.querySelectorAll('.prow--main')).toHaveLength(2);
    expect(w6.querySelectorAll('.prow--extra')).toHaveLength(0);
    expect(within(w6).getByText('обяз. 0/2')).toBeInTheDocument();
    for (let n = 0; n <= 14; n++) expect(region(new RegExp(`^W${n} · `)).querySelectorAll('.prow--main').length).toBeGreaterThan(0);

    const extra = region(/^Дополнительно · 27/);
    expect(within(extra).getAllByRole('link')).toHaveLength(27);
    expect(extra.querySelectorAll('.prow--main')).toHaveLength(0);
    expect(within(within(extra).getByRole('group', { name: 'Бэкенд-классика' })).getAllByRole('link')).toHaveLength(9);
    expect(screen.getByText('обяз. 0/21 · доп. 0/27')).toBeInTheDocument();
  });
});

describe('SdPage: list', () => {
  it('filters by week (the extra pool too) and search, keeping the filters in the URL', async () => {
    const { router } = await open('/sd', 'System design');
    await userEvent.click(screen.getByRole('button', { name: /^Списком/ }));
    expect(screen.getByText('Показано 48 из 48')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Обязательность' })).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Неделя' }), 'extra');
    expect(screen.getByText('Показано 27 из 48')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Поиск по названию и id' }), 'chat');
    expect(screen.getByText('Показано 1 из 48')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Embeddable Streaming Chat Widget/ })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?view=list&week=extra&q=chat');
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить всё' }));
    expect(screen.getByText('Показано 48 из 48')).toBeInTheDocument();
  });
});

describe('system design stays a separate scope', () => {
  it('an SD outcome changes neither the plan counts nor the sidebar progress', async () => {
    const before = countByStatus(planProblems, (id) => statusOf(progressStore.getState().progress, id));
    await act(async () => progressActions.setOutcome('w00-d1', 'clean', null));
    const after = countByStatus(planProblems, (id) => statusOf(progressStore.getState().progress, id));
    expect(after).toEqual(before);
    expect(after.total).toBe(62);
    await open('/sd', 'System design');
    expect(screen.getByText('обяз. 1/21 · доп. 0/27')).toBeInTheDocument();
  });

  it('g s opens the section', async () => {
    await open('/roadmap', 'Роадмап');
    fireEvent.keyDown(window, { key: 'g' });
    await act(async () => { fireEvent.keyDown(window, { key: 's' }); });
    expect(await screen.findByRole('heading', { level: 1, name: 'System design' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Задачи system design', current: 'page' })).toBeInTheDocument();
  });
});
