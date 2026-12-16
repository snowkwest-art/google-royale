import { useState, type ReactNode } from 'react';
import type { TestsFile } from '../../../content/types';
import { copyFromCard, type CaseFields, type ParsedSignature } from '../../../domain/customCases';
import type { CustomCases } from './useCustomCases';

export type PanelTab = 'cases' | 'result';

/** What to type for the structure types of tests.json; plain values show their TypeScript type instead. */
const IO_HINT: Record<string, string> = {
  list: 'массив значений списка, например [1,2,3]',
  tree: 'массив по уровням, null для пустых мест',
  cycleList: '[значения, индекс узла, куда ведёт хвост, или -1]',
  graph: 'список смежности',
  atLeastPredicate: 'число: первый «плохой» элемент',
  countedArray: 'массив',
  guessApi: 'число: загаданное значение',
  hidden: 'массив значений общего хвоста (в функцию не передаётся)',
};

interface Props {
  tab: PanelTab;
  onTab(tab: PanelTab): void;
  tests: TestsFile | null;
  signature: ParsedSignature | null;
  custom: CustomCases;
  result: ReactNode;
}

type Selected = { kind: 'example' | 'custom'; i: number };

function Field({ id, label, aria, hint, value, error, readOnly, rows = 1, onChange }: {
  id: string; label: string; aria?: string; hint?: string; value: string; error?: string; readOnly: boolean; rows?: number; onChange(v: string): void;
}) {
  return (
    <div className="tp__field">
      <label htmlFor={id} className="tp__label"><span className="mono">{label}</span>{hint && <span className="meta"> {hint}</span>}</label>
      <textarea
        id={id}
        aria-label={aria ?? `Аргумент ${label}`}
        className="mono"
        rows={rows}
        spellCheck={false}
        value={value}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p id={`${id}-err`} className="tp__err error t-small">{error}</p>}
    </div>
  );
}

const errorOf = (errors: { field: string; message: string }[], field: string) => errors.find((e) => e.field === field)?.message;

export function TestsPanel({ tab, onTab, tests, signature, custom, result }: Props) {
  const examples = (tests?.cases ?? []).filter((c) => c.example);
  const [selected, setSelected] = useState<Selected>({ kind: 'example', i: 0 });
  const isClass = tests !== null && 'class' in tests;

  const cur: { fields: CaseFields; readOnly: boolean; errors: { field: string; message: string }[] } | null =
    selected.kind === 'custom' && custom.rows[selected.i]
      ? { fields: custom.rows[selected.i], readOnly: false, errors: custom.errors[selected.i] }
      : examples[selected.i]
        ? { fields: copyFromCard(examples[selected.i] as Parameters<typeof copyFromCard>[0], examples[selected.i].name), readOnly: true, errors: [] }
        : null;

  const ioArgs = tests && 'io' in tests ? tests.io?.args : undefined;
  const hintFor = (i: number) => {
    const t = ioArgs?.[i];
    return (typeof t === 'string' && IO_HINT[t]) || signature?.params[i]?.type;
  };

  const addCase = (fields?: CaseFields) => {
    custom.add(fields);
    setSelected({ kind: 'custom', i: custom.rows.length });
  };

  return (
    <section className="tp" aria-label="Тесты">
      <div role="tablist" aria-label="Панель тестов" className="tabs">
        <button type="button" role="tab" aria-selected={tab === 'cases'} className="tabs__tab" onClick={() => onTab('cases')}>Тесткейсы</button>
        <button type="button" role="tab" aria-selected={tab === 'result'} className="tabs__tab" onClick={() => onTab('result')}>Результат</button>
      </div>

      {tab === 'cases' && (
        <div role="tabpanel" className="tp__body">
          <div className="tp__chips">
            {examples.map((c, i) => (
              <button key={c.name} type="button" className="chip" aria-pressed={selected.kind === 'example' && selected.i === i} onClick={() => setSelected({ kind: 'example', i })}>{c.name}</button>
            ))}
            {custom.rows.map((r, i) => (
              <button key={i} type="button" className={`chip chip--own${custom.errors[i].length ? ' is-bad' : ''}`} aria-pressed={selected.kind === 'custom' && selected.i === i} onClick={() => setSelected({ kind: 'custom', i })}>{r.name}</button>
            ))}
            <button type="button" className="btn btn--small" disabled={!custom.canAdd} onClick={() => addCase()}>+ Кейс</button>
          </div>

          {cur && (
            <div className="tp__form">
              {!cur.readOnly && (
                <div className="tp__field">
                  <label className="tp__label" htmlFor="tp-name">Имя кейса</label>
                  <input id="tp-name" value={cur.fields.name} aria-invalid={errorOf(cur.errors, 'name') ? true : undefined}
                    onChange={(e) => custom.update(selected.i, { ...cur.fields, name: e.target.value })} />
                  {errorOf(cur.errors, 'name') && <p className="tp__err error t-small">{errorOf(cur.errors, 'name')}</p>}
                </div>
              )}
              {cur.fields.kind === 'function' ? (
                <>
                {Array.from({ length: Math.max(signature?.params.length ?? 0, ioArgs?.length ?? 0) }, (_, i) => {
                  const f = cur.fields as Extract<CaseFields, { kind: 'function' }>;
                  const label = signature?.params[i]?.name ?? 'общий хвост';
                  return (
                    <Field key={`${label}-${i}`} id={`tp-arg-${i}`} label={label} hint={hintFor(i)} value={f.args[i] ?? ''} readOnly={cur.readOnly}
                      error={errorOf(cur.errors, `arg${i}`)}
                      onChange={(v) => custom.update(selected.i, { ...f, args: Array.from({ length: Math.max(f.args.length, i + 1) }, (_, j) => (j === i ? v : f.args[j] ?? '')) })} />
                  );
                })}
                {errorOf(cur.errors, 'args') && <p className="tp__err error t-small" role="alert">{errorOf(cur.errors, 'args')}</p>}
                </>
              ) : (
                <>
                  <Field id="tp-ops" label="операции" aria="Операции" hint="JSON: конструктор и вызовы методов" value={cur.fields.ops} readOnly={cur.readOnly}
                    error={errorOf(cur.errors, 'ops')} onChange={(v) => custom.update(selected.i, { ...(cur.fields as Extract<CaseFields, { kind: 'class' }>), ops: v })} />
                  <Field id="tp-cargs" label="аргументы" aria="Аргументы операций" hint="JSON: массив массивов" value={cur.fields.args} readOnly={cur.readOnly}
                    error={errorOf(cur.errors, 'args')} onChange={(v) => custom.update(selected.i, { ...(cur.fields as Extract<CaseFields, { kind: 'class' }>), args: v })} />
                </>
              )}
              <Field id="tp-expected" label="Ожидается" aria="Ожидается" hint={cur.readOnly ? undefined : 'необязательно: без него ответ даст эталон'}
                value={cur.fields.expected} readOnly={cur.readOnly} error={errorOf(cur.errors, 'expected')}
                onChange={(v) => custom.update(selected.i, { ...cur.fields, expected: v })} />
              <div className="tp__actions">
                {cur.readOnly ? (
                  <button type="button" className="btn btn--small" disabled={!custom.canAdd} onClick={() => addCase(copyFromCard(examples[selected.i] as Parameters<typeof copyFromCard>[0], custom.nextName()))}>
                    Скопировать пример в свои
                  </button>
                ) : (
                  <button type="button" className="btn btn--small btn--danger" onClick={() => { custom.remove(selected.i); setSelected({ kind: 'example', i: 0 }); }}>Удалить</button>
                )}
                {errorOf(cur.errors, 'size') && <span className="error t-small">{errorOf(cur.errors, 'size')}</span>}
                {isClass && <span className="meta t-small">Для класса: первая операция — конструктор, ответ на неё null.</span>}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'result' && <div role="tabpanel" className="tp__body">{result}</div>}
    </section>
  );
}
