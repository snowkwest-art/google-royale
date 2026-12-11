import { useState, type ChangeEvent } from 'react';
import { problems } from '../../content';
import { sdById } from '../../content/sd';
import { codeActions, useCodeState } from '../../progress/codeStore';
import { exportProgress, parseImport, type ImportResult } from '../../progress/io';
import { settingsStore, useSettings, type Theme } from '../../progress/settings';
import { progressActions, useProgress } from '../../progress/store';
import { formatStamp, plural } from '../../ui/format';
import { downloadText } from '../../ui/hooks';

// Import keeps progress of problems and of system design cards (TASK-006: one journal, ids never overlap).
const KNOWN_IDS = new Set([...problems.map((p) => p.id), ...sdById.keys()]);
const THEMES: [Theme, string][] = [['system', 'как в системе'], ['light', 'светлая'], ['dark', 'тёмная']];
const problemsWord = (n: number) => `${n} ${plural(n, 'задача', 'задачи', 'задач')}`;
/** «5 задач и 2 карточкам system design»: SD cards share the journal but are counted apart, in export and import alike. */
function marksWord(ids: readonly string[]): string {
  const sd = ids.filter((id) => sdById.has(id)).length;
  const sdPart = sd > 0 ? ` и ${sd} ${plural(sd, 'карточке', 'карточкам', 'карточкам')} system design` : '';
  return problemsWord(ids.length - sd) + sdPart;
}

/** FR-013 + theme (NFR-008). */
export default function SettingsPage() {
  const progress = useProgress();
  const settings = useSettings();
  const { code } = useCodeState();
  const [includeCode, setIncludeCode] = useState(true);
  const codeCount = Object.keys(code.problems).length;
  const [pending, setPending] = useState<Extract<ImportResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setPending(null);
      setError('Не удалось прочитать файл.');
      return;
    }
    const result = parseImport(text, KNOWN_IDS);
    if (result.ok) {
      setPending(result);
      setError(null);
    } else {
      setPending(null);
      setError(result.error);
    }
  }

  return (
    <section className="page page--narrow">
      <header className="page__head">
        <h1 className="t-h1">Настройки</h1>
      </header>

      <section className="card" aria-labelledby="theme-h">
        <h2 id="theme-h" className="t-label card__title">Тема</h2>
        <div className="seg" role="group" aria-labelledby="theme-h">
          {THEMES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="seg__btn"
              aria-pressed={settings.theme === value}
              onClick={() => settingsStore.set({ theme: value })}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="card" aria-labelledby="export-h">
        <h2 id="export-h" className="t-label card__title">Экспорт</h2>
        <p>Отметки по {marksWord(Object.keys(progress.problems))}, обновлено <span className="mono">{formatStamp(progress.updatedAt)}</span>.</p>
        <label className="check">
          <input type="checkbox" checked={includeCode} onChange={(e) => setIncludeCode(e.target.checked)} />
          <span>Включить мой код и свои тесты ({problemsWord(codeCount)})</span>
        </label>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const { filename, json } = exportProgress(progress, new Date(), includeCode ? code : null);
            downloadText(filename, json);
          }}
        >
          Скачать прогресс (JSON)
        </button>
      </section>

      <section className="card" aria-labelledby="import-h">
        <h2 id="import-h" className="t-label card__title">Импорт</h2>
        <p className="t-small meta">Файл, скачанный кнопкой «Скачать прогресс». Перед заменой покажем, что в нём.</p>
        <label className="filebtn">
          <input type="file" accept="application/json,.json" onChange={onFile} aria-label="Файл прогресса" />
          <span className="btn" aria-hidden="true">Выбрать файл…</span>
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        {pending && (
          <div className="confirm">
            <p>
              В файле отметки по {marksWord(Object.keys(pending.progress.problems))}, обновлён {formatStamp(pending.updatedAt)}.
              {pending.dropped.length > 0 && ` Неизвестные задачи будут пропущены: ${pending.dropped.join(', ')}.`}
              {pending.code && ` Весь сохранённый код (черновики, принятые решения, свои тесты) будет заменён кодом из файла (${problemsWord(pending.codeProblems ?? 0)}); по остальным задачам он пропадёт. Код из файла не запускается сам: он откроется в редакторе, запускаете его вы.`}
              {pending.codeInvalid && ' Код в файле не прошёл проверку и будет пропущен.'}
              {' '}Текущие отметки будут заменены.
            </p>
            <div className="confirm__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  progressActions.replace(pending.progress);
                  if (pending.code) codeActions.replace(pending.code);
                  setPending(null);
                  setMessage('Прогресс загружен.');
                }}
              >
                Заменить
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setPending(null)}>Отмена</button>
            </div>
          </div>
        )}
      </section>

      {message && <p role="status" className="note-ok">{message}</p>}

      <section className="danger-zone" aria-labelledby="reset-h">
        <h2 id="reset-h" className="t-label">Опасная зона</h2>
        <div className="card card--danger">
          <h3 className="t-h3">Сбросить все отметки</h3>
          <p className="t-small meta">Попытки, заметки, открытые подсказки и отметки КТ удалятся. Сначала скачайте прогресс.</p>
          <label className="field">
            <span>Чтобы сбросить все отметки, введите «сбросить»</span>
            <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          </label>
          <button
            type="button"
            className="btn btn--danger"
            disabled={confirmText.trim().toLowerCase() !== 'сбросить'}
            onClick={() => {
              progressActions.reset();
              setConfirmText('');
              setMessage('Прогресс сброшен.');
            }}
          >
            Сбросить прогресс
          </button>
        </div>
      </section>
    </section>
  );
}
