import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { patternTitle, roadmap } from '../../content';
import { DIFFICULTIES, FORMATS, type ProblemFilters, type Scope } from '../../domain/selectors';
import { STATUSES } from '../../domain/types';
import { Kbd } from '../../ui/Badges';
import { Icon } from '../../ui/Icon';
import { FORMAT_LABEL, SCOPE_LABEL, STATUS_LABEL } from '../../ui/labels';

/** The four sets of the segmented control. An empty scope in the URL is the default set, plan and pool (FR-007). */
export type ProblemSet = 'main' | 'plan' | 'pool' | 'ladder';
export const SET_SCOPES: Record<ProblemSet, Scope[]> = {
  main: ['plan', 'pool-1', 'pool-2', 'pool-3'],
  plan: ['plan'],
  pool: ['pool-1', 'pool-2', 'pool-3'],
  ladder: ['ladder'],
};
const SET_LABEL: Record<ProblemSet, string> = { main: 'План и пул', plan: 'План', pool: 'Пул', ladder: 'Ступени' };
const POOLS: Scope[] = ['pool-1', 'pool-2', 'pool-3'];

/** Which set a scope belongs to; null for a hand-made mix from the URL (e.g. plan + ladder). */
export function setOf(scope: Scope[]): ProblemSet | null {
  if (!scope.length) return 'main';
  const only = (allowed: Scope[]) => scope.every((s) => allowed.includes(s));
  if (only(['plan'])) return 'plan';
  if (only(POOLS)) return 'pool';
  if (only(['ladder'])) return 'ladder';
  if (SET_SCOPES.main.every((s) => scope.includes(s)) && !scope.includes('ladder')) return 'main';
  return null;
}

interface Option { value: string; label: string }
const opts = (values: readonly string[], label: (v: string) => string = (v) => v): Option[] =>
  values.map((value) => ({ value, label: label(value) }));

/** Button + popover with checkboxes (TASK-002, FilterMenu). Esc or a click outside closes it; focus returns to the button. */
function FilterMenu({ label, options, selected, onChange, countOf, extra }: {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
  countOf?: (value: string) => number;
  extra?: () => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popId = useId();
  const active = selected.length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <div
      className="fmenu"
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={`fmenu__btn${active ? ' is-active' : ''}`}
        aria-expanded={open}
        aria-controls={popId}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        {active > 0 && <span className="fmenu__count">{active}</span>}
        <Icon name="chevron" className="fmenu__chev" />
      </button>
      {open && (
        <div className="fmenu__pop" id={popId}>
          {options.length > 8 && (
            <input
              type="search"
              className="fmenu__search"
              placeholder="Найти…"
              aria-label={`Найти: ${label}`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
            />
          )}
          {options.length > 0 && (
            <fieldset className="fmenu__list">
              <legend className="sr-only">{label}</legend>
              {shown.map((o) => {
                const on = selected.includes(o.value);
                const n = countOf?.(o.value);
                return (
                  <label key={o.value} className={`fmenu__item${n === 0 && !on ? ' is-empty' : ''}`}>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
                    />
                    <span className="fmenu__label">{o.label}</span>
                    {n !== undefined && <span className="fmenu__n" aria-hidden="true">{n}</span>}
                  </label>
                );
              })}
              {shown.length === 0 && <p className="t-small meta">Нет совпадений.</p>}
            </fieldset>
          )}
          {extra?.()}
        </div>
      )}
    </div>
  );
}

/** Tri-state yes / no / any inside the «Ещё» menu. */
function YesNo({ legend, value, onChange }: { legend: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <fieldset className="fmenu__yn">
      <legend>{legend}</legend>
      <div className="seg seg--small" role="group" aria-label={legend}>
        {([[null, 'все'], [true, 'да'], [false, 'нет']] as const).map(([v, text]) => (
          <button key={text} type="button" className="seg__btn" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </fieldset>
  );
}

interface ActiveChip { key: string; label: string; remove: () => void }

function activeChips(f: ProblemFilters, onChange: (patch: Partial<ProblemFilters>) => void): ActiveChip[] {
  const list = <K extends 'phase' | 'week' | 'pattern' | 'format' | 'difficulty' | 'status'>(key: K, label: (v: string) => string) =>
    (f[key] as string[]).map((v) => ({
      key: `${key}:${v}`,
      label: label(v),
      remove: () => onChange({ [key]: (f[key] as string[]).filter((x) => x !== v) } as Partial<ProblemFilters>),
    }));
  const pools = setOf(f.scope) === 'pool' && f.scope.length < POOLS.length
    ? f.scope.map((s) => ({ key: `scope:${s}`, label: SCOPE_LABEL[s], remove: () => onChange({ scope: f.scope.filter((x) => x !== s) }) }))
    : [];
  return [
    ...list('phase', (v) => `Фаза ${v}`),
    ...list('week', (v) => v),
    ...list('pattern', patternTitle),
    ...list('format', (v) => FORMAT_LABEL[v as keyof typeof FORMAT_LABEL]),
    ...list('difficulty', (v) => v),
    ...list('status', (v) => STATUS_LABEL[v as keyof typeof STATUS_LABEL]),
    ...pools,
    ...(f.grind75 !== null ? [{ key: 'g75', label: `Grind 75: ${f.grind75 ? 'да' : 'нет'}`, remove: () => onChange({ grind75: null }) }] : []),
    ...(f.card !== null ? [{ key: 'card', label: `Карточка: ${f.card ? 'есть' : 'нет'}`, remove: () => onChange({ card: null }) }] : []),
  ];
}

/** TASK-002, FilterToolbar: search and the set on the first line; menus, active chips and reset on the second. */
export function FilterToolbar({ filters, onChange, searchRef, setCounts, countOf }: {
  filters: ProblemFilters;
  onChange: (patch: Partial<ProblemFilters>) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  setCounts: Record<ProblemSet, number>;
  /** How many problems of the current set a facet value would show, the other filters kept. */
  countOf: (facet: keyof ProblemFilters, value: string) => number;
}) {
  const set = setOf(filters.scope);
  const chips = activeChips(filters, onChange);
  const menu = (facet: 'phase' | 'week' | 'pattern' | 'format' | 'difficulty' | 'status', label: string, options: Option[]) => (
    <FilterMenu
      label={label}
      options={options}
      selected={filters[facet] as string[]}
      onChange={(v) => onChange({ [facet]: v } as Partial<ProblemFilters>)}
      countOf={(v) => countOf(facet, v)}
    />
  );
  const moreCount = (filters.grind75 !== null ? 1 : 0) + (filters.card !== null ? 1 : 0)
    + (set === 'pool' && filters.scope.length < POOLS.length ? filters.scope.length : 0);
  return (
    <div className="ftool">
      <div className="ftool__row">
        <label className="search">
          <Icon name="search" className="search__icon" />
          <span className="sr-only">Поиск</span>
          <input
            ref={searchRef}
            type="search"
            value={filters.q}
            placeholder="Поиск: two sum, w02-04…"
            aria-keyshortcuts="/"
            onChange={(e) => onChange({ q: e.target.value })}
          />
          {!filters.q && <Kbd>/</Kbd>}
        </label>
        <div className="seg" role="group" aria-label="Набор задач">
          {(Object.keys(SET_SCOPES) as ProblemSet[]).map((s) => (
            <button
              key={s}
              type="button"
              className="seg__btn"
              aria-pressed={set === s}
              onClick={() => onChange({ scope: s === 'main' ? [] : SET_SCOPES[s] })}
            >
              {SET_LABEL[s]} <span className="seg__n">{setCounts[s]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="ftool__row ftool__row--menus">
        {menu('phase', 'Фаза', opts(['1', '2', '3', '4'], (v) => `Фаза ${v}`))}
        {menu('week', 'Неделя', opts(roadmap.weeks.map((w) => w.id)))}
        {menu('pattern', 'Паттерн', opts(roadmap.patterns.map((p) => p.id), patternTitle))}
        {menu('format', 'Формат', opts(FORMATS, (v) => FORMAT_LABEL[v as keyof typeof FORMAT_LABEL]))}
        {menu('difficulty', 'Сложность', opts(DIFFICULTIES))}
        {menu('status', 'Статус', opts(STATUSES, (v) => STATUS_LABEL[v as keyof typeof STATUS_LABEL]))}
        <FilterMenu
          label={moreCount ? `Ещё · ${moreCount}` : 'Ещё'}
          options={set === 'pool' ? opts(POOLS, (v) => SCOPE_LABEL[v as Scope]) : []}
          selected={set === 'pool' && filters.scope.length < POOLS.length ? filters.scope : []}
          onChange={(v) => onChange({ scope: v.length ? (v as Scope[]) : SET_SCOPES.pool })}
          countOf={(v) => countOf('scope', v)}
          extra={() => (
            <>
              <YesNo legend="Grind 75" value={filters.grind75} onChange={(grind75) => onChange({ grind75 })} />
              <YesNo legend="Есть карточка" value={filters.card} onChange={(card) => onChange({ card })} />
            </>
          )}
        />
        {chips.length > 0 && (
          <>
            <span className="ftool__sep" aria-hidden="true" />
            <ul className="ftool__chips" aria-label="Активные фильтры">
              {chips.map((c) => (
                <li key={c.key}>
                  <button type="button" className="chip chip--active" onClick={c.remove} aria-label={`Убрать фильтр ${c.label}`}>
                    {c.label}<Icon name="close" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {(chips.length > 0 || filters.q) && (
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => onChange({
              q: '', phase: [], week: [], pattern: [], format: [], difficulty: [], status: [],
              grind75: null, card: null, scope: set === 'pool' ? [...POOLS] : filters.scope,
            })}
          >
            Сбросить всё
          </button>
        )}
      </div>
    </div>
  );
}
