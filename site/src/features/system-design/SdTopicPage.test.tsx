import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};

describe('SdTopicPage (TASK-007)', () => {
  it('shows a conspectus with its week, check date, draft tag, contents and where to train', async () => {
    await open('/sd/topics/sd-radio', 'RADIO: каркас ответа');
    expect(screen.getByText(/^W0 · .* · теория$/)).toBeInTheDocument();
    expect(screen.getByText(/^сверено \d{2}\.\d{2}\.\d{4}$/)).toBeInTheDocument();
    expect(screen.getByText('черновик')).toBeInTheDocument();
    expect(screen.getByText('В 24 задачах: 19 обяз., 5 доп. — список в конце страницы.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Шаги' })).toBeInTheDocument();
    // The list follows the text (review: 24 chips above it pushed the conspectus off the first screen).
    const train = screen.getByRole('navigation', { name: 'Где тренировать' });
    const steps = screen.getByRole('heading', { level: 2, name: 'Шаги' });
    expect(steps.compareDocumentPosition(train) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const mandatory = within(within(train).getByRole('group', { name: 'Обязательные' })).getAllByRole('link');
    const extra = within(within(train).getByRole('group', { name: 'Дополнительные' })).getAllByRole('link');
    expect([mandatory.length, extra.length]).toEqual([19, 5]);
    expect(mandatory[0]).toHaveAttribute('href', '/sd/w00-d1');
    expect(extra[0].textContent).toMatch(/^доп\. · ex-\d{2} /);
    // Links inside the conspectus lead to cards and topics.
    expect(screen.getByRole('link', { name: 'News Feed' })).toHaveAttribute('href', '#/sd/w05-d1'); // compiled HTML: a hash link
  });

  it('links its neighbours in plan order and keeps «Теория» in the crumbs', async () => {
    await open('/sd/topics/sd-radio', 'RADIO: каркас ответа');
    const crumbs = screen.getByRole('navigation', { name: 'Путь' });
    expect(within(crumbs).getByRole('link', { name: 'Теория' })).toHaveAttribute('href', '/sd/topics');
    const pn = screen.getByRole('navigation', { name: 'Соседние страницы' });
    expect(within(pn).getByRole('link', { name: /sd-component-api/ })).toHaveAttribute('href', '/sd/topics/sd-component-api');
    expect(within(pn).getByRole('link', { name: /sd-google-round/ })).toHaveAttribute('href', '/sd/topics/sd-google-round');
    expect(within(pn).getByRole('link', { name: /sd-component-api/ })).not.toHaveTextContent('→');
  });

  it('marks a neighbour in the next theory week', async () => {
    await open('/sd/topics/sd-component-api', 'API компонента');
    const pn = screen.getByRole('navigation', { name: 'Соседние страницы' });
    expect(within(pn).getByRole('link', { name: /sd-rendering/ })).toHaveTextContent('→ W1');
  });

  it('opens a topic without a conspectus as a stub with where to train', async () => {
    await open('/sd/topics/sd-rendering', 'Рендеринг');
    expect(screen.getByText(/^Конспект готовится\. Пока можно тренироваться на задачах ниже/)).toBeInTheDocument();
    expect(screen.queryByText(/^сверено/)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Ключевые идеи' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Где тренировать' })).toBeInTheDocument();
  });

  it('says so for a topic that is not in the plan', async () => {
    renderApp('/sd/topics/sd-nope');
    expect(await screen.findByRole('heading', { name: 'Тема не найдена' })).toBeInTheDocument();
  });
});
