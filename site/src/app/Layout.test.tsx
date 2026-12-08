import { act, fireEvent, screen } from '@testing-library/react';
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

  it('opens and closes the hotkeys help with ? and Esc', async () => {
    renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog', { name: 'Горячие клавиши' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
