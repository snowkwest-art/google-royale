import { expect, test, type Page } from '@playwright/test';

// Monday of W1: the plan has problems on this day.
const PLAN_DAY = new Date('2027-01-04T09:00:00+01:00');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(PLAN_DAY);
});

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const attempt = (page: Page) => page.getByRole('region', { name: 'Попытка' });

test('today → problem → hint → outcome survives a reload', async ({ page }) => {
  await page.goto('./');
  await expect(h1(page)).toContainText('W1');
  await page.getByRole('region', { name: 'Задачи на сегодня' }).getByRole('link').first().click();
  await expect(h1(page)).toHaveText('Pair With Target Sum');

  await page.getByRole('button', { name: 'Открыть подсказку 1 из 3' }).click();
  await attempt(page).getByRole('button', { name: 'С подсказкой' }).click();
  await page.reload();

  await expect(attempt(page).locator('.badge', { hasText: 'с подсказкой' })).toBeVisible();
  await expect(page.getByText('Подсказка 1 · направление')).toBeVisible();
});

test('a deep link opens the problem directly', async ({ page }) => {
  await page.goto('#/problems/w02-04');
  await expect(h1(page)).toHaveText('Level Ledger');
  await expect(page.locator('.signature')).toContainText('new LevelLedger(changes: number[])');
});

test('export → reset → import restores progress', async ({ page }) => {
  await page.goto('#/problems/w01-01');
  await attempt(page).getByRole('button', { name: 'Не решил' }).click();

  await page.goto('#/settings');
  await expect(page.getByText('Отметки по 1 задача')).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Скачать прогресс (JSON)' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('gprep-progress-2027-01-04.json');
  const file = await download.path();

  await page.getByLabel('Чтобы сбросить все отметки, введите «сбросить»').fill('сбросить');
  await page.getByRole('button', { name: 'Сбросить прогресс' }).click();
  await expect(page.getByText('Отметки по 0 задач')).toBeVisible();

  await page.getByLabel('Файл прогресса').setInputFiles(file);
  await page.getByRole('button', { name: 'Заменить' }).click();
  await expect(page.getByRole('status')).toHaveText('Прогресс загружен.');
  await expect(page.getByText('Отметки по 1 задача')).toBeVisible();
});

test('j and k walk through problems in plan order', async ({ page }) => {
  await page.goto('#/problems/w01-01');
  await expect(h1(page)).toHaveText('Pair With Target Sum');
  await page.keyboard.press('j');
  await expect(h1(page)).toHaveText('Tile Rearrangement Check');
  await page.keyboard.press('k');
  await expect(h1(page)).toHaveText('Pair With Target Sum');
});

test('the hotkeys help is modal: page keys are ignored, Esc closes it and focus comes back', async ({ page }) => {
  await page.goto('#/problems/w01-01');
  await expect(h1(page)).toHaveText('Pair With Target Sum');
  const hint = page.getByRole('button', { name: 'Открыть подсказку 1 из 3' });
  await hint.focus();
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Горячие клавиши' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('j');
  await page.keyboard.press('Tab');
  await expect(dialog).toContainText('Закрыть'); // still there
  // The page behind is inert: Tab stays in the dialog or leaves for the browser UI (body), never a page control.
  expect(await dialog.evaluate((d) => d.contains(document.activeElement) || document.activeElement === document.body)).toBe(true);
  await expect(h1(page)).toHaveText('Pair With Target Sum');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(hint).toBeFocused();
});

test.describe('at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the pattern graph fits without horizontal scroll (NFR-003)', async ({ page }) => {
    await page.goto('#/patterns');
    await expect(page.getByRole('group', { name: /^Карта паттернов/ })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});

test('system design: the section opens on its week, a card shows its diagrams after the lock (TASK-006)', async ({ page }) => {
  await page.goto('#/sd');
  await expect(h1(page)).toHaveText('System design');
  await expect(page.getByRole('region', { name: /^W1 · .* · сейчас$/ })).toBeVisible();
  await page.getByRole('link', { name: /Modal Dialog/ }).click();
  await expect(h1(page)).toHaveText('Modal Dialog');
  const solution = page.getByRole('region', { name: 'Решение' });
  await expect(solution.locator('figure.diagram svg')).toHaveCount(0);
  await solution.getByRole('button', { name: 'Показать решение' }).click();
  const diagram = solution.locator('figure.diagram svg').first();
  await expect(diagram).toBeVisible();
  // Drawn at its natural width (ADR-013): never squeezed below what mermaid laid out.
  expect((await diagram.boundingBox())!.width).toBeGreaterThan(200);
});

test('system design theory: from the sidebar to a topic and on to a card (TASK-007)', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Теория system design' }).click();
  await expect(h1(page)).toHaveText('Теория system design');
  await page.getByRole('main').getByRole('link', { name: 'RADIO: каркас ответа' }).click();
  await expect(h1(page)).toHaveText('RADIO: каркас ответа');
  await expect(page.getByRole('heading', { level: 2, name: 'Шаги' })).toBeVisible();
  await expect(page.locator('.base-doc figure.diagram svg')).toBeVisible();
  await page.getByRole('navigation', { name: 'Где тренировать' }).getByRole('link').first().click();
  await expect(h1(page)).toHaveText('Modal Dialog');
});
