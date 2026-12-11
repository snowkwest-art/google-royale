import { VERDICT_LABEL } from '../../../ui/labels';
import type { CaseEntry, PlannedCase, RunMode, RunReport } from './runner/protocol';

const show = (v: unknown): string => {
  const text = JSON.stringify(v);
  if (text === undefined) return 'undefined';
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
};

/** Values, output and errors are shown as text only, never as HTML (ADR-008). */
function Block({ label, value }: { label: string; value: string }) {
  return (
    <div className="res__block">
      <span className="t-label">{label}</span>
      <pre className="res__pre">{value}</pre>
    </div>
  );
}

function Failure({ entry }: { entry: CaseEntry }) {
  if (entry.error !== 'Wrong answer') return <Block label="Ошибка" value={entry.error ?? 'Неизвестная ошибка'} />;
  if (entry.perf) return <p className="t-small">Неверный ответ на большом входе (данные не показываются).</p>;
  return (
    <>
      {entry.input !== undefined && <Block label="Ввод" value={show(entry.input)} />}
      <Block label="Получено" value={show(entry.got)} />
      <Block label={entry.vsReference ? 'Эталон' : 'Ожидается'} value={show(entry.expected)} />
    </>
  );
}

function CaseRow({ planned, entry }: { planned: PlannedCase; entry: CaseEntry | null }) {
  const state = entry === null ? 'не запускался' : entry.ok ? 'пройден' : 'не пройден';
  return (
    <li className={`case${entry && !entry.ok ? ' is-bad' : ''}`}>
      <p className="case__head">
        <span role="img" aria-label={state}>{entry === null ? '–' : entry.ok ? '✓' : '✗'}</span>
        <span className="mono">{planned.name}</span>
        {planned.perf && <span className="tag">perf</span>}
        {entry ? <span className="meta mono">{entry.ms} мс</span> : <span className="meta">не запускался</span>}
      </p>
      {entry && !entry.ok && <Failure entry={entry} />}
      {entry?.ok && entry.vsReference && <Block label="Эталон совпал" value={show(entry.expected)} />}
      {entry && entry.logs.length > 0 && (
        <details>
          <summary>Вывод ({entry.logs.length})</summary>
          <pre className="res__pre">{entry.logs.join('\n')}{entry.logsTruncated ? '\n…вывод обрезан' : ''}</pre>
        </details>
      )}
    </li>
  );
}

/**
 * One live region that is mounted for the whole life of the editor: a region that appears together with its text
 * is often not announced. It says only «Выполняется…», then the verdict and the score, not the whole report.
 */
export function RunAnnouncer({ report, running, note }: { report: RunReport | null; running: RunMode | null; note?: string }) {
  let text = '';
  if (running) text = `Выполняется ${running === 'submit' ? 'Submit' : 'Run'}…`;
  else if (report?.status === 'unavailable') text = 'Запуск кода недоступен в этом браузере';
  else if (report?.verdict) text = `${VERDICT_LABEL[report.verdict]}, ${report.passed}/${report.total}${note ? `. ${note}` : ''}`;
  return <div role="status" aria-live="polite" aria-label="Статус запуска" className="sr-only">{text}</div>;
}

export function ResultView({ report, running }: { report: RunReport | null; running: RunMode | null }) {
  if (running) return <p className="meta res__empty">Выполняется {running === 'submit' ? 'Submit' : 'Run'}…</p>;
  if (!report) return <p className="meta res__empty">Run проверяет примеры и ваши кейсы, Submit — все кейсы карточки.</p>;
  if (report.status === 'unavailable') {
    return (
      <p role="alert" className="banner">
        Запуск кода недоступен в этом браузере. Редактор и сохранение работают.{report.message ? ` (${report.message})` : ''}
      </p>
    );
  }
  const verdict = report.verdict!;
  return (
    <div className="res" role="region" aria-label="Результат запуска">
      <h3 className={`verdict verdict--${verdict}`}>{VERDICT_LABEL[verdict]}</h3>
      <p className="mono t-small">{report.passed}/{report.total} · {report.ms} мс · {report.mode === 'submit' ? 'Submit' : 'Run'}</p>
      {report.loadError ? (
        <>
          <pre className="res__pre">{report.loadError.message}</pre>
          {report.loadError.line && <p className="t-small">Строка {report.loadError.line}</p>}
        </>
      ) : (
        <ol className="res__list">
          {report.planned.map((p, i) => <CaseRow key={i} planned={p} entry={report.entries[i] ?? null} />)}
        </ol>
      )}
    </div>
  );
}
