import { useEffect, useRef, useState } from 'react';
import type { Solution } from '../../../progress/codeSchema';
import { formatStamp } from '../../../ui/format';
import { CodeView } from './CodeView';
import { solutionPreview } from './solutionPreview';

interface Props {
  solutions: readonly Solution[];
  /** Hash of today's starter code: a solution written for another one is marked. */
  starterHash: string;
  onOpen(solution: Solution): void;
  /** Returns whether the solution was deleted (the user may decline the confirmation). */
  onDelete(solution: Solution): boolean;
}

const lineCount = (code: string) => code.split('\n').length;

/** «Решения (n)» (D6), LeetCode «Submissions»-style: the list of accepted solutions, newest first, and a read-only detail. */
export function SolutionsTab({ solutions, starterHash, onOpen, onDelete }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The button that had focus is unmounted when the view switches: hand focus to a row (or the tab) instead of <body>.
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const focusNext = useRef<string | 'tab' | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (target === null || selectedId !== null) return;
    focusNext.current = null;
    const row = target === 'tab' ? undefined : rows.current.get(target);
    (row ?? document.getElementById('stmt-tab-solutions'))?.focus();
  });
  const back = (id: string) => {
    focusNext.current = id;
    setSelectedId(null);
  };
  const remove = (solution: Solution) => {
    const shown = [...solutions].reverse();
    const at = shown.findIndex((s) => s.id === solution.id);
    const near = shown[at + 1] ?? shown[at - 1];
    if (!onDelete(solution)) return;
    focusNext.current = near?.id ?? 'tab';
    setSelectedId(null);
  };

  if (solutions.length === 0) {
    return <p className="meta">Пока нет принятых решений. Решение сохраняется здесь после Submit со статусом «Принято».</p>;
  }

  const selected = solutions.find((s) => s.id === selectedId) ?? null;
  if (selected) {
    return (
      <section aria-label="Выбранное решение" className="sols__view">
        <div className="sols__bar">
          <button type="button" className="btn btn--link" onClick={() => back(selected.id)}>← Все решения</button>
          <div className="sols__actions">
            <button type="button" className="btn btn--small btn--primary" onClick={() => onOpen(selected)}>Открыть в редакторе</button>
            <button type="button" className="btn btn--small" onClick={() => void navigator.clipboard?.writeText(selected.code)}>Скопировать</button>
            <button type="button" className="btn btn--small" onClick={() => remove(selected)}>Удалить</button>
          </div>
        </div>
        <p className="t-small meta">
          Принято {formatStamp(selected.at)}
          {selected.starterHash !== starterHash && ' · написано под прежнюю версию стартового кода'}
        </p>
        <CodeView code={selected.code} label="Код решения (только чтение)" />
      </section>
    );
  }

  return (
    <ul aria-label="Сохранённые решения" className="sols">
      {[...solutions].reverse().map((s) => (
        <li key={s.id}>
          <button
            type="button"
            className="sols__item"
            ref={(el) => { if (el) rows.current.set(s.id, el); else rows.current.delete(s.id); }}
            onClick={() => setSelectedId(s.id)}>
            <span className="meta sols__meta">
              {formatStamp(s.at)} · {lineCount(s.code)} стр.
              {s.starterHash !== starterHash && ' · под прежний стартовый код'}
            </span>
            <code className="sols__preview">{solutionPreview(s.code)}</code>
          </button>
        </li>
      ))}
    </ul>
  );
}
