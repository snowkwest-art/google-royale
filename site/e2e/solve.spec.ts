import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Monday of W1, as in smoke.spec.ts.
const PLAN_DAY = new Date('2027-01-04T09:00:00+01:00');
// `npm run e2e -w site` runs from site/.
const reference = readFileSync(path.resolve(process.cwd(), '../content/problems/w01-01-pair-with-target-sum/solution.js'), 'utf8');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(PLAN_DAY);
});

const editor = (page: Page) => page.getByRole('textbox', { name: 'Код решения' });
const submit = (page: Page) => page.getByRole('button', { name: /^Submit/ }).click();

/** insertText is one input event: no auto-closing brackets, no per-key handlers. */
async function setCode(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('the reference solution is accepted; the result shows on the reading page and the draft survives a reload', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await setCode(page, reference);
  await submit(page);
  await expect(page.getByRole('heading', { name: 'Принято' })).toBeVisible({ timeout: 20_000 });

  await page.waitForTimeout(700); // the draft is saved 500 ms after the last edit
  await page.reload();
  await expect(editor(page)).toContainText('One pass with a value');

  await page.goto('#/problems/w01-01');
  const attempt = page.getByRole('region', { name: 'Попытка' });
  await expect(attempt).toContainText(/Submit сегодня: \d+\/\d+ ✓/);
  await expect(attempt.getByRole('button', { name: 'Чисто' })).toHaveClass(/is-suggested/);
  await expect(attempt.locator('.badge', { hasText: 'не начата' })).toBeVisible(); // Submit marked nothing (D1)
});

test('an infinite loop ends as «Превышено время» in under 10 s and the page stays responsive', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await setCode(page, 'export function pairWithTargetSum(nums, target) { while (true) {} }');
  const started = Date.now();
  await submit(page);
  await expect(page.getByRole('heading', { name: 'Превышено время' })).toBeVisible({ timeout: 10_000 });
  expect(Date.now() - started).toBeLessThan(10_000);
  await page.getByRole('tab', { name: 'Тесткейсы' }).click(); // the page thread was never blocked
  await expect(page.getByRole('button', { name: '+ Кейс' })).toBeVisible();
});

test('an own case without an expected value is answered by the reference («Эталон»)', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await page.getByRole('button', { name: '+ Кейс' }).click();
  await page.getByRole('textbox', { name: 'Аргумент nums' }).fill('[1,2,3]');
  await page.getByRole('textbox', { name: 'Аргумент target' }).fill('5');
  await page.getByRole('button', { name: /^Run/ }).click();
  const result = page.getByRole('region', { name: 'Результат запуска' });
  await expect(result).toContainText('Эталон', { timeout: 20_000 });
  await expect(result).toContainText('[1,2]'); // 2 + 3 at indices 1 and 2; the starter code answers nothing
});

test('the editor gives no hints, popups or lint marks (D4)', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('const prices = [1];\nret');
  await page.keyboard.type('\ncons');
  await page.keyboard.type('\nprices.');
  await page.locator('.cm-content').getByText('prices').first().hover();
  await page.waitForTimeout(800);
  for (const selector of ['.cm-tooltip', '.cm-tooltip-autocomplete', '.cm-lintRange', '.cm-diagnostic']) {
    await expect(page.locator(selector)).toHaveCount(0);
  }
});

test('«Сбросить к стартовому коду» brings the starter back and keeps nothing of the draft in the editor', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await setCode(page, 'export function pairWithTargetSum() { return [0, 1]; } // mine');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Сбросить к стартовому коду' }).click();
  await expect(editor(page)).toContainText('your code here');
  await expect(editor(page)).not.toContainText('// mine');
  await page.getByRole('button', { name: 'Вернуть', exact: true }).click();
  await expect(editor(page)).toContainText('// mine');
});

test('«Решения (n)»: the same code stays one solution, one changed character is a second, «Открыть в редакторе» replaces the draft after a confirmation', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  const done = page.getByRole('heading', { name: 'Принято' });
  const history = page.getByRole('tab', { name: /^Решения \(\d+\)$/ });

  await setCode(page, reference);
  await submit(page);
  await expect(done).toBeVisible({ timeout: 20_000 });
  await expect(history).toHaveText('Решения (1)');

  await submit(page); // the same code again
  await page.waitForTimeout(1500);
  await expect(history).toHaveText('Решения (1)');

  await setCode(page, `${reference}\n// one more`);
  await submit(page);
  await expect(history).toHaveText('Решения (2)', { timeout: 20_000 });

  await setCode(page, 'export function pairWithTargetSum() { return []; } // draft');
  await history.click();
  await page.getByRole('list', { name: 'Сохранённые решения' }).getByRole('listitem').last().getByRole('button').click(); // the first, oldest
  for (const name of ['Открыть в редакторе', 'Скопировать', 'Удалить']) {
    await expect(page.getByRole('region', { name: 'Выбранное решение' }).getByRole('button', { name })).toBeInViewport();
  }
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('Текущий черновик будет заменён этим решением');
    void dialog.accept();
  });
  await page.getByRole('region', { name: 'Выбранное решение' }).getByRole('button', { name: 'Открыть в редакторе' }).click();
  await expect(editor(page)).not.toContainText('// draft');
  await expect(editor(page)).toContainText('One pass with a value');
  await expect(editor(page)).not.toContainText('// one more');
  await expect(history).toHaveText('Решения (2)');
});
