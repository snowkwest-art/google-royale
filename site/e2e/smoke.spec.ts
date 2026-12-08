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

test.describe('at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the pattern graph fits without horizontal scroll (NFR-003)', async ({ page }) => {
    await page.goto('#/patterns');
    await expect(page.getByRole('group', { name: /^Карта паттернов/ })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});
