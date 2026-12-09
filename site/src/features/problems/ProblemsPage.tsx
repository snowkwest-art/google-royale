import { Fragment, useEffect, useRef } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { ladderLevelTitle, patternTitle, problems, roadmap } from '../../content';
import type { ProblemIndexItem } from '../../content/types';
import {
  DEFAULT_FILTERS, filterProblems, filtersToParams, parseFilters, scopeOf, sortProblems,
  type ProblemFilters, type SortKey,
} from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { DifficultyBadge, FormatBadge, SourceLink, StatusDot } from '../../ui/Badges';
import { formatShort } from '../../ui/format';
import { useHotkey, useToday } from '../../ui/hooks';
import { FilterToolbar, SET_SCOPES, setOf, type ProblemSet } from './FilterBar';

const placeOf = (p: ProblemIndexItem) =>
  p.kind === 'ladder' ? `ступени · ${ladderLevelTitle(p.level ?? 0)}` : (p.week ?? `пул ${p.poolLevel}`);

const KNOWN = { weeks: roadmap.weeks.map((w) => w.id), patterns: roadmap.patterns.map((p) => p.id) };

const SET_COUNTS = Object.fromEntries(
  (Object.keys(SET_SCOPES) as ProblemSet[]).map((s) => [s, problems.filter((p) => SET_SCOPES[s].includes(scopeOf(p))).length]),
) as Record<ProblemSet, number>;

/** An empty scope means the default set, plan and pool: FR-007 lists 85 problems, the ladder is opt-in. */
const effective = (f: ProblemFilters): ProblemFilters => (f.scope.length ? f : { ...f, scope: SET_SCOPES.main });

function SortHeader({ label, sortKey, filters, onChange }: {
  label: string; sortKey: SortKey; filters: ProblemFilters; onChange: (patch: Partial<ProblemFilters>) => void;
}) {
  const active = filters.sort === sortKey;
  return (
    <th aria-sort={active ? (filters.desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => onChange({ sort: sortKey, desc: active ? !filters.desc : false })}>
        {label}<span aria-hidden="true" className="th-sort__arrow">{active ? (filters.desc ? '↓' : '↑') : ''}</span>
      </button>
    </th>
  );
}

const COLS = 8;

/** FR-007, FR-008: plan, pool and ladder problems by set; filter state lives in the URL (TASK-002, A-03). */
export default function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const progress = useProgress();
  const today = useToday();
  const searchRef = useRef<HTMLInputElement>(null);
  const status = (id: string) => statusOf(progress, id);
  const filters = parseFilters(params, KNOWN);
  const eff = effective(filters);
  const set = setOf(filters.scope);
  const setTotal = set ? SET_COUNTS[set] : filterProblems(problems, { ...DEFAULT_FILTERS, scope: eff.scope }, status).length;
  const rows = sortProblems(filterProblems(problems, eff, status), filters.sort, filters.desc);
  const update = (patch: Partial<ProblemFilters>) => setParams(filtersToParams({ ...filters, ...patch }), { replace: true });
  const countOf = (facet: keyof ProblemFilters, value: string) =>
    filterProblems(problems, { ...eff, [facet]: [value] }, status).length;
  // The ladder reads as a ladder: rows grouped by pattern and level, in roadmap order.
  const grouped = set === 'ladder' && filters.sort === 'date' && !filters.desc;

  useEffect(() => {
    if ((location.state as { focusSearch?: boolean } | null)?.focusSearch) searchRef.current?.focus();
  }, [location.state]);
  useHotkey('/', () => searchRef.current?.focus());

  return (
    <section className="page page--wide">
      <header className="page__head">
        <h1 className="t-h1">Задачи</h1>
      </header>
      <FilterToolbar filters={filters} onChange={update} searchRef={searchRef} setCounts={SET_COUNTS} countOf={countOf} />
      <p className="t-small meta ftool__status" role="status">Показано {rows.length} из {setTotal}</p>
      {rows.length === 0 ? (
        <div className="empty">
          <p className="empty__title">Ничего не найдено.</p>
          <p className="t-small meta">Попробуйте другой набор или уберите часть фильтров.</p>
          <button type="button" className="btn" onClick={() => update(DEFAULT_FILTERS)}>Сбросить фильтры</button>
        </div>
      ) : (
        <table className="ptable">
          <thead>
            <tr>
              <th><span className="sr-only">Статус</span></th>
              <SortHeader label="ID" sortKey="id" filters={filters} onChange={update} />
              <th>Задача</th>
              <th>Паттерн</th>
              <SortHeader label="Неделя · дата" sortKey="date" filters={filters} onChange={update} />
              <th>Формат</th>
              <SortHeader label="Сложность" sortKey="difficulty" filters={filters} onChange={update} />
              <th><abbr title="Входит в Grind 75">G75</abbr></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p, i) => {
              const groupKey = `${p.patterns[0]}:${p.level}`;
              const prev = rows[i - 1];
              const head = grouped && (!prev || `${prev.patterns[0]}:${prev.level}` !== groupKey);
              const isToday = p.date === today;
              return (
                <Fragment key={p.id}>
                  {head && (
                    <tr className="ptable__group">
                      <th colSpan={COLS} scope="colgroup">
                        {patternTitle(p.patterns[0])} · {ladderLevelTitle(p.level ?? 0)}
                      </th>
                    </tr>
                  )}
                  <tr className={isToday ? 'is-today' : undefined}>
                    <td><StatusDot status={status(p.id)} /></td>
                    <td className="t-id">{p.id}</td>
                    <td className="ptable__title">
                      <Link to={`/problems/${p.id}`}>{p.title ?? p.source.title}</Link>
                      <div className="ptable__src">
                        <SourceLink source={p.source} />
                        {!p.hasCard && <span className="tag">карточка готовится</span>}
                      </div>
                    </td>
                    <td className="t-small">{p.patterns.map(patternTitle).join(', ')}</td>
                    <td className="mono t-small">
                      {placeOf(p)}
                      {p.date && <span className="meta"> · {formatShort(p.date)}</span>}
                    </td>
                    <td>{p.format ? <FormatBadge format={p.format} /> : <span className="meta">—</span>}</td>
                    <td><DifficultyBadge difficulty={p.source.difficulty} /></td>
                    <td>{p.grind75 ? <span title="Grind 75" aria-label="Grind 75">★</span> : ''}</td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
