import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('app shell', () => {
  it('shows the sidebar sections and a not-found page for an unknown path', async () => {
    renderApp('/nope');
    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument();
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getAllByRole('link').map((a) => a.getAttribute('aria-label'))).toEqual(
      ['Сегодня', 'Роадмап', 'Задачи', 'Паттерны', 'Задачи system design', 'Теория system design', 'База'],
    );
    // Three scopes: the algorithm plan, system design and the fundamentals.
    expect(within(sections).getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(
      ['Алгоритмы', 'System design', 'База'],
    );
    expect(within(within(sections).getByRole('group', { name: 'Алгоритмы' })).getAllByRole('link')).toHaveLength(4);
    // TASK-007: the theory sits next to the SD cards.
    expect(within(within(sections).getByRole('group', { name: 'System design' })).getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Настройки' })).toHaveAttribute('href', '/settings');
  });

  it('marks the current section, weeks included under the roadmap', async () => {
    renderApp('/weeks/W3');
    await screen.findByRole('heading', { level: 1, name: /^W3 · / });
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getByRole('link', { name: 'Роадмап' })).toHaveAttribute('aria-current', 'page');
  });

  it('lists all 17 weeks by phase and folds them away, remembering it', async () => {
    renderApp('/nope');
    const tree = await screen.findByRole('navigation', { name: 'Недели плана' });
    expect(within(tree).getAllByRole('link')).toHaveLength(17);
    await userEvent.click(within(tree).getByRole('button', { name: 'Все недели', expanded: true }));
    expect(within(tree).queryAllByRole('link')).toHaveLength(0);
    expect(localStorage.getItem('gprep.settings')).toContain('"weeksOpen":false');
  });

  it('marks «Теория» on a topic page and «Задачи» on an SD card (TASK-007)', async () => {
    const { router } = renderApp('/sd/topics/sd-radio');
    await screen.findByRole('heading', { level: 1, name: 'RADIO: каркас ответа' });
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getByRole('link', { name: 'Теория system design' })).toHaveAttribute('aria-current', 'page');
    expect(within(sections).getByRole('link', { name: 'Задачи system design' })).not.toHaveAttribute('aria-current');
    await act(() => router.navigate('/sd/w00-d1'));
    await screen.findByRole('heading', { level: 1, name: 'Modal Dialog' });
    expect(within(sections).getByRole('link', { name: 'Задачи system design' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens the theory with g k, even on a page where k alone means «previous»', async () => {
    const { router } = renderApp('/problems/w00-02');
    await screen.findByRole('heading', { level: 1 });
    const visited: string[] = [];
    const stop = router.subscribe((state) => visited.push(state.location.pathname));
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'k' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/sd/topics'));
    stop();
    // k alone would open the previous problem: the g sequence must swallow it.
    expect(visited.filter((p) => p.startsWith('/problems/') && p !== '/problems/w00-02')).toEqual([]);
  });

  it('goes to a section with g and a letter', async () => {
    const { router } = renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'p' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems'));
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'b' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/base'));
  });

  it('opens the hotkeys help with ? as a modal dialog and closes it when the dialog closes (Esc)', async () => {
    renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    fireEvent.keyDown(window, { key: '?' });
    const dialog = screen.getByRole('dialog', { name: 'Горячие клавиши' });
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog).toHaveAttribute('open');
    // Esc on a modal <dialog> closes it natively and fires "close" (covered for real in e2e).
    act(() => (dialog as HTMLDialogElement).close());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ignores page hotkeys while the help is open', async () => {
    const { router } = renderApp('/problems/w01-01');
    await screen.findByRole('heading', { level: 1, name: 'Pair With Target Sum' });
    fireEvent.keyDown(window, { key: '?' });
    fireEvent.keyDown(window, { key: 'j' });
    fireEvent.keyDown(window, { key: 'h' });
    expect(router.state.location.pathname).toBe('/problems/w01-01');
    expect(localStorage.getItem('gprep.progress') ?? '').not.toContain('"hints":1');
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'j' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-02'));
  });

  it('collapses the sidebar and remembers it', async () => {
    renderApp('/nope');
    fireEvent.click(await screen.findByRole('button', { name: 'Свернуть панель' }));
    expect(screen.getByRole('button', { name: 'Развернуть панель' })).toHaveAttribute('aria-expanded', 'false');
    expect(localStorage.getItem('gprep.settings')).toContain('"sidebarCollapsed":true');
    fireEvent.click(screen.getByRole('button', { name: 'Развернуть панель' }));
  });

  describe('the sidebar on the solve page', () => {
    const settings = () => localStorage.getItem('gprep.settings');
    const toggle = (name: 'Свернуть панель' | 'Развернуть панель') => screen.getByRole('button', { name });
    const openSolve = async () => {
      const r = renderApp('/problems/w01-01/solve');
      await screen.findByRole('textbox', { name: 'Код решения' });
      return r;
    };

    it('starts collapsed, and the toggle expands and collapses it without touching the saved preference', async () => {
      await openSolve();
      expect(toggle('Развернуть панель')).toHaveAttribute('aria-expanded', 'false');
      expect(document.querySelector('.shell')).toHaveClass('shell--collapsed');
      fireEvent.click(toggle('Развернуть панель'));
      expect(toggle('Свернуть панель')).toHaveAttribute('aria-expanded', 'true');
      expect(document.querySelector('.shell')).not.toHaveClass('shell--collapsed');
      fireEvent.click(toggle('Свернуть панель'));
      expect(document.querySelector('.shell')).toHaveClass('shell--collapsed');
      expect(settings() ?? '').not.toContain('"sidebarCollapsed":true');
    });

    it('leaving restores the saved preference, and entering again collapses it again', async () => {
      const { router } = await openSolve();
      fireEvent.click(toggle('Развернуть панель'));
      await act(() => router.navigate('/roadmap'));
      await screen.findByRole('heading', { level: 1, name: 'Роадмап' });
      expect(document.querySelector('.shell')).not.toHaveClass('shell--collapsed'); // saved: expanded
      await act(() => router.navigate('/problems/w01-01/solve'));
      await screen.findByRole('textbox', { name: 'Код решения' });
      expect(document.querySelector('.shell')).toHaveClass('shell--collapsed');
    });

    it('a saved collapsed preference stays collapsed after leaving, and the normal toggle still writes it', async () => {
      const { router } = renderApp('/roadmap');
      fireEvent.click(await screen.findByRole('button', { name: 'Свернуть панель' }));
      expect(settings()).toContain('"sidebarCollapsed":true');
      await act(() => router.navigate('/problems/w01-01/solve'));
      await screen.findByRole('textbox', { name: 'Код решения' });
      fireEvent.click(toggle('Развернуть панель'));
      expect(settings()).toContain('"sidebarCollapsed":true'); // untouched by the solve page
      await act(() => router.navigate('/roadmap'));
      await screen.findByRole('heading', { level: 1, name: 'Роадмап' });
      expect(document.querySelector('.shell')).toHaveClass('shell--collapsed');
    });
  });

  it('survives a scrollTo that returns a Promise (current Chromium) on navigation', async () => {
    vi.mocked(window.scrollTo).mockReturnValue(Promise.resolve() as never);
    const { router } = renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    await act(() => router.navigate('/roadmap'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Роадмап' })).toBeInTheDocument();
    vi.mocked(window.scrollTo).mockReset();
  });
});
