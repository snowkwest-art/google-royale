import { useState, type ChangeEvent } from 'react';
import { problems } from '../../content';
import { exportProgress, parseImport, type ImportResult } from '../../progress/io';
import { settingsStore, useSettings, type Theme } from '../../progress/settings';
import { progressActions, useProgress } from '../../progress/store';
import { formatStamp, plural } from '../../ui/format';
import { downloadText } from '../../ui/hooks';

const KNOWN_IDS = new Set(problems.map((p) => p.id));
const THEMES: [Theme, string][] = [['system', 'как в системе'], ['light', 'светлая'], ['dark', 'тёмная']];
const problemsWord = (n: number) => `${n} ${plural(n, 'задача', 'задачи', 'задач')}`;

/** FR-013 + theme (NFR-008). */
export default function SettingsPage() {
  const progress = useProgress();
  const settings = useSettings();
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

  const count = Object.keys(progress.problems).length;
  return (
    <section className="page">
      <h1>Настройки</h1>

      <section className="panel" aria-labelledby="export-h">
        <h2 id="export-h">Экспорт</h2>
        <p>Отметки по {problemsWord(count)}, обновлено {formatStamp(progress.updatedAt)}.</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const { filename, json } = exportProgress(progress);
            downloadText(filename, json);
          }}
        >
          Скачать прогресс (JSON)
        </button>
      </section>

      <section className="panel" aria-labelledby="import-h">
        <h2 id="import-h">Импорт</h2>
        <label className="field">
          <span>Файл прогресса</span>
          <input type="file" accept="application/json,.json" onChange={onFile} />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        {pending && (
          <div className="confirm">
            <p>
              В файле отметки по {problemsWord(pending.problems)}, обновлён {formatStamp(pending.updatedAt)}.
              {pending.dropped.length > 0 && ` Неизвестные задачи будут пропущены: ${pending.dropped.join(', ')}.`}
              {' '}Текущие отметки будут заменены.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                progressActions.replace(pending.progress);
                setPending(null);
                setMessage('Прогресс загружен.');
              }}
            >
              Заменить
            </button>{' '}
            <button type="button" className="btn btn--link" onClick={() => setPending(null)}>Отмена</button>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="reset-h">
        <h2 id="reset-h">Сброс</h2>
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
      </section>

      <section className="panel" aria-labelledby="theme-h">
        <h2 id="theme-h">Тема</h2>
        <fieldset className="radios">
          <legend className="sr-only">Тема</legend>
          {THEMES.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="theme"
                value={value}
                checked={settings.theme === value}
                onChange={() => settingsStore.set({ theme: value })}
              />{' '}
              {label}
            </label>
          ))}
        </fieldset>
      </section>

      {message && <p role="status">{message}</p>}
    </section>
  );
}
