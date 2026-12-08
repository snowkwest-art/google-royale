import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('app shell', () => {
  it('shows the sidebar sections and a not-found page for an unknown path', async () => {
    renderApp('/nope');
    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument();
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(sections).toHaveTextContent('Сегодня');
    expect(sections).toHaveTextContent('Настройки');
  });

  it('lists all 17 weeks in the sidebar tree', async () => {
    renderApp('/nope');
    const tree = await screen.findByRole('navigation', { name: 'Недели плана' });
    expect(tree.querySelectorAll('details')).toHaveLength(17);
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

  it('survives a scrollTo that returns a Promise (current Chromium) on navigation', async () => {
    vi.mocked(window.scrollTo).mockReturnValue(Promise.resolve() as never);
    const { router } = renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    await act(() => router.navigate('/roadmap'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Роадмап' })).toBeInTheDocument();
    vi.mocked(window.scrollTo).mockReset();
  });
});
