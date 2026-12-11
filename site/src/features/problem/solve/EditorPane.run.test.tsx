import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { codeStore } from '../../../progress/codeStore';
import { progressStore } from '../../../progress/store';
import { cardLoaders } from '../../../content/loaders';
import { editorText, editorView, typeInEditor } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';
import { startRun } from './runner/client';
import type { CaseEntry, RunReport } from './runner/protocol';

vi.mock('./runner/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./runner/client')>()),
  startRun: vi.fn(),
}));

const entry = (patch: Partial<CaseEntry> = {}): CaseEntry =>
  ({ name: 'c1', source: 'card', perf: false, ok: true, ms: 1, logs: [], logsTruncated: false, ...patch });
const report = (patch: Partial<RunReport> = {}): RunReport => ({
  status: 'done', mode: 'submit', verdict: 'accepted', loadError: null,
  planned: [{ name: 'c1', source: 'card', perf: false, timeLimitMs: null }], entries: [entry()],
  passed: 1, total: 1, ms: 12, at: '2027-01-04T09:00:00.000Z', ...patch,
});
const answer = (r: RunReport) => vi.mocked(startRun).mockReturnValue({ result: Promise.resolve(r), cancel: vi.fn() });

const open = async () => {
  renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
};
const clickSubmit = () => userEvent.click(screen.getByRole('button', { name: /^Submit/ }));
const clickRun = () => userEvent.click(screen.getByRole('button', { name: /^Run/ }));
// userEvent.type treats [ and { as key descriptors; the fields hold JSON, so set the value directly.
const fill = (name: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });

beforeEach(() => {
  vi.mocked(startRun).mockReset();
  answer(report());
});

describe('Submit', () => {
  it('runs every card case, shows «Принято» and stores the result in gprep.code only (D1)', async () => {
    await open();
    typeInEditor('export function pairWithTargetSum() {}');
    await clickSubmit();
    expect(await screen.findByRole('heading', { name: 'Принято' })).toBeInTheDocument();
    expect(vi.mocked(startRun).mock.calls[0][0]).toMatchObject({ mode: 'submit', code: 'export function pairWithTargetSum() {}' });
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.lastSubmit).toMatchObject({ passed: 1, total: 1, verdict: 'accepted' });
    expect(rec.solutions.map((s) => s.code)).toEqual(['export function pairWithTargetSum() {}']);
    expect(progressStore.getState().progress.problems['w01-01']).toBeUndefined(); // no attempt, no status
  });

  it('keeps the earlier solutions and adds none when a later Submit fails', async () => {
    await open();
    typeInEditor('v1');
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Принято' });
    answer(report({ verdict: 'wrong', passed: 0, entries: [entry({ ok: false, error: 'Wrong answer', got: 1, expected: 2, input: [[1], 2] })] }));
    typeInEditor('v2');
    await clickSubmit();
    expect(await screen.findByRole('heading', { name: 'Неверный ответ' })).toBeInTheDocument();
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.lastSubmit?.verdict).toBe('wrong');
    expect(rec.solutions.map((s) => s.code)).toEqual(['v1']);
  });

  it('a wrong Submit adds no solution, but the draft keeps the wrong code', async () => {
    answer(report({ verdict: 'wrong', passed: 0, entries: [entry({ ok: false, error: 'Wrong answer', got: 1, expected: 2, input: [[1], 2] })] }));
    await open();
    typeInEditor('wrong attempt');
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Неверный ответ' });
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.solutions).toEqual([]);
    expect(rec.draft).toBe('wrong attempt');
    expect(screen.getByRole('tab', { name: 'Решения (0)' })).toBeInTheDocument();
  });

  it('the same accepted code twice stays one solution; one changed character is a second (D6)', async () => {
    await open();
    typeInEditor('same code');
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Принято' });
    await clickSubmit();
    await waitFor(() => expect(codeStore.getState().code.problems['w01-01'].lastSubmit).toBeDefined());
    expect(codeStore.getState().code.problems['w01-01'].solutions).toHaveLength(1);
    expect(screen.getByRole('tab', { name: 'Решения (1)' })).toBeInTheDocument();
    typeInEditor('same code!');
    await clickSubmit();
    expect(await screen.findByRole('tab', { name: 'Решения (2)' })).toBeInTheDocument();
    expect(codeStore.getState().code.problems['w01-01'].solutions.map((x) => x.code)).toEqual(['same code', 'same code!']);
  });

  it('a full list blocks adding, says so, and loses nothing; deleting one makes room', async () => {
    const full = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, code: `old ${i}`, at: '2027-01-04T09:00:00.000Z', starterHash: 'h' }));
    codeStore.update((c) => ({ ...c, problems: { 'w01-01': { draft: null, draftAt: 'x', starterHash: 'h', solutions: full, custom: [] } } }));
    await open();
    typeInEditor('a 21st solution');
    await clickSubmit();
    expect(await screen.findByText(/Принято, но не сохранено/)).toHaveTextContent('Удалите одно');
    expect(codeStore.getState().code.problems['w01-01'].solutions).toEqual(full);
    expect(codeStore.getState().code.problems['w01-01'].lastSubmit?.verdict).toBe('accepted');

    await userEvent.click(screen.getByRole('tab', { name: 'Решения (20)' }));
    await userEvent.click(screen.getAllByRole('button', { name: /стр\./ })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(screen.queryByText(/Принято, но не сохранено/)).not.toBeInTheDocument();
    await clickSubmit();
    expect(await screen.findByRole('tab', { name: 'Решения (20)' })).toBeInTheDocument();
    expect(codeStore.getState().code.problems['w01-01'].solutions.at(-1)?.code).toBe('a 21st solution');
  });

  describe('the full-list notice (m18)', () => {
    const full = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, code: `old ${i}`, at: '2027-01-04T09:00:00.000Z', starterHash: 'h' }));
    const seedFull = () => codeStore.update((c) => ({ ...c, problems: { 'w01-01': { draft: null, draftAt: 'x', starterHash: 'h', solutions: full, custom: [] } } }));

    it('is announced through the persistent run-status region, not a region that appears with its text', async () => {
      seedFull();
      await open();
      const live = screen.getByRole('status', { name: 'Статус запуска' });
      typeInEditor('a 21st solution');
      await clickSubmit();
      await screen.findByText(/Принято, но не сохранено/);
      expect(live).toHaveTextContent('Принято, 1/1');
      expect(live).toHaveTextContent('Список решений заполнен');
      expect(screen.queryByRole('status', { name: 'Список решений заполнен' })).not.toBeInTheDocument();
    });

    it('disappears once the draft changes after that Submit', async () => {
      seedFull();
      await open();
      typeInEditor('a 21st solution');
      await clickSubmit();
      await screen.findByText(/Принято, но не сохранено/);
      typeInEditor('a 21st solution!');
      await waitFor(() => expect(screen.queryByText(/Принято, но не сохранено/)).not.toBeInTheDocument());
    });
  });

  it('shows input, got and expected for a wrong answer', async () => {
    answer(report({ verdict: 'wrong', passed: 0, entries: [entry({ ok: false, error: 'Wrong answer', got: [0, 0], expected: [1, 3], input: [[8, 3, 14, 6], 9] })] }));
    await open();
    await clickSubmit();
    const result = await screen.findByRole('region', { name: 'Результат запуска' });
    expect(within(result).getByText('[[8,3,14,6],9]')).toBeInTheDocument();
    expect(within(result).getByText('[0,0]')).toBeInTheDocument();
    expect(within(result).getByText('[1,3]')).toBeInTheDocument();
  });

  it('is not recorded when the run could not start', async () => {
    answer(report({ status: 'unavailable', verdict: null, message: 'blocked', planned: [], entries: [], total: 0, passed: 0 }));
    await open();
    await clickSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Запуск кода недоступен в этом браузере');
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
    typeInEditor('still editable');
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('still editable');
  });
});

describe('Run', () => {
  it('runs with the own cases and loads the reference only when one has no expected value', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,2,3]');
    fill('Аргумент target', '5');
    await clickRun();
    await waitFor(() => expect(startRun).toHaveBeenCalled());
    const req = vi.mocked(startRun).mock.calls[0][0];
    expect(req.mode).toBe('run');
    expect(req.custom).toEqual([{ name: 'Мой 1', args: [[1, 2, 3], 5] }]);
    expect(req.reference).toContain('export function pairWithTargetSum');
  });

  it('does not load the reference when every own case has an expected value', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,2,3]');
    fill('Аргумент target', '5');
    fill('Ожидается', '[1,2]');
    await clickRun();
    await waitFor(() => expect(startRun).toHaveBeenCalled());
    expect(vi.mocked(startRun).mock.calls[0][0].reference).toBeUndefined();
  });

  it('is disabled while an own case has broken JSON, Submit is not', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,');
    expect(screen.getByRole('button', { name: /^Run/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Submit/ })).toBeEnabled();
  });

  it('shows the reference answer for an own case without expected', async () => {
    answer(report({
      mode: 'run', verdict: 'wrong', passed: 0,
      planned: [{ name: 'Мой 1', source: 'custom', perf: false, timeLimitMs: null }],
      entries: [entry({ name: 'Мой 1', source: 'custom', ok: false, error: 'Wrong answer', vsReference: true, got: [0, 0], expected: [1, 2], input: [[1, 2, 3], 5] })],
    }));
    await open();
    await clickRun();
    const result = await screen.findByRole('region', { name: 'Результат запуска' });
    expect(within(result).getByText('Эталон')).toBeInTheDocument();
    expect(within(result).getByText('[1,2]')).toBeInTheDocument();
  });

  it('puts a compile error and its line in the result and on the editor', async () => {
    answer(report({ verdict: 'compile', loadError: { kind: 'syntax', message: 'SyntaxError: Unexpected token', line: 2 }, entries: [], passed: 0 }));
    await open();
    typeInEditor('line one\nline two');
    await clickRun();
    expect(await screen.findByRole('heading', { name: 'Ошибка компиляции' })).toBeInTheDocument();
    expect(screen.getByText('SyntaxError: Unexpected token')).toBeInTheDocument();
    expect(document.querySelector('.cm-run-error-line')).toHaveTextContent('line two');
  });

  it('shows the log output of a case', async () => {
    answer(report({ mode: 'run', entries: [entry({ logs: ['hello from the case'] })] }));
    await open();
    await clickRun();
    expect(await screen.findByText('hello from the case')).toBeInTheDocument();
  });
});

describe('hotkeys', () => {
  it("Ctrl+' runs and Ctrl+Enter submits, also from inside the editor", async () => {
    await open();
    fireEvent.keyDown(editorView().contentDOM, { key: "'", ctrlKey: true });
    await waitFor(() => expect(vi.mocked(startRun).mock.calls.at(-1)?.[0].mode).toBe('run'));
    fireEvent.keyDown(editorView().contentDOM, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(vi.mocked(startRun).mock.calls.at(-1)?.[0].mode).toBe('submit'));
  });

  it('single-key hotkeys stay quiet while typing in the editor', async () => {
    await open();
    editorView().contentDOM.focus();
    fireEvent.keyDown(editorView().contentDOM, { key: 'j' });
    fireEvent.keyDown(editorView().contentDOM, { key: 'h' });
    expect(screen.queryByText('Подсказка 1 · направление')).not.toBeInTheDocument();
    expect(document.querySelector('.solve')).not.toBeNull(); // still on the solve page
  });

  it('Esc hands the focus to the Run button', async () => {
    await open();
    editorView().contentDOM.focus();
    fireEvent.keyDown(editorView().contentDOM, { key: 'Escape' });
    expect(screen.getByRole('button', { name: /^Run/ })).toHaveFocus();
  });
});

describe('the starter code is never stored (D5)', () => {
  it('Submit of the untouched starter is not recorded as accepted', async () => {
    await open();
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Принято' });
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.lastSubmit).toMatchObject({ verdict: 'accepted' });
    expect(rec.solutions ?? []).toEqual([]);
  });

  it('an edit that returns the text to the starter leaves no draft', async () => {
    await open();
    const starter = (await cardLoaders.get('w01-01')!()).starter!;
    expect(editorText()).toBe(starter);
    typeInEditor(`${starter}x`);
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe(`${starter}x`);
    typeInEditor(starter);
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
  });
});

describe('the verdict is announced', () => {
  const live = () => screen.getByRole('status', { name: 'Статус запуска' });

  it('a status region stays mounted from the start and ends with the verdict and the score', async () => {
    await open();
    const node = live();
    expect(node).toHaveTextContent('');
    expect(node).toHaveAttribute('aria-live', 'polite');
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Принято' });
    expect(live()).toBe(node);
    expect(node).toHaveTextContent('Принято, 1/1');
  });

  it('keeps working when the result tab is not the open one', async () => {
    await open();
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Принято' });
    await userEvent.click(screen.getByRole('tab', { name: 'Тесткейсы' }));
    expect(live()).toHaveTextContent('Принято, 1/1');
  });
});
