import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};

describe('«База»', () => {
  it('lists the topics in order and opens one', async () => {
    const { router } = await open('/base', 'База');
    const links = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/base/'));
    expect(links.map((a) => a.textContent)).toEqual(['Как работает интернет', 'Unit-тесты']);
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getByRole('link', { name: 'База' })).toHaveAttribute('aria-current', 'page');

    await userEvent.click(links[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Как работает интернет' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/base/internet');
  });

  it('renders a topic with its contents and a link to the next topic, keeping «База» active', async () => {
    await open('/base/internet', 'Как работает интернет');
    expect(screen.getByRole('heading', { level: 2, name: '4. Найти адрес: DNS' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '4. Найти адрес: DNS' })).toBeInTheDocument(); // the table of contents
    expect(screen.getByRole('link', { name: /unit-testing/ })).toHaveAttribute('href', '/base/unit-testing');
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getByRole('link', { name: 'База' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows not found for an unknown topic', async () => {
    renderApp('/base/nope');
    expect(await screen.findByRole('heading', { name: 'Тема не найдена' })).toBeInTheDocument();
  });
});
