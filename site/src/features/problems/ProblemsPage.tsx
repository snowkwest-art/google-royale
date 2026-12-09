import { useEffect, useRef } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { ladderLevelTitle, patternTitle, problems, roadmap } from '../../content';
import type { ProblemIndexItem } from '../../content/types';
import {
  DEFAULT_FILTERS, filterProblems, filtersToParams, parseFilters, sortProblems,
  type ProblemFilters, type SortKey,
} from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { DifficultyBadge, FormatBadge, SourceLink, StatusDot } from '../../ui/Badges';
import { formatShort } from '../../ui/format';
import { useHotkey } from '../../ui/hooks';
import { FilterBar } from './FilterBar';

const placeOf = (p: ProblemIndexItem) =>
  p.kind === 'ladder' ? `ступени · ${ladderLevelTitle(p.level ?? 0)}` : (p.week ?? `пул ${p.poolLevel}`);

const KNOWN = { weeks: roadmap.weeks.map((w) => w.id), patterns: roadmap.patterns.map((p) => p.id) };

function SortHeader({ label, sortKey, filters, onChange }: {
  label: string; sortKey: SortKey; filters: ProblemFilters; onChange: (patch: Partial<ProblemFilters>) => void;
}) {
  const active = filters.sort === sortKey;
  return (
    <th aria-sort={active ? (filters.desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => onChange({ sort: sortKey, desc: active ? !filters.desc : false })}>
        {label}{active ? (filters.desc ? ' ↓' : ' ↑') : ''}
      </button>
    </th>
  );
}

/** FR-007, FR-008: every plan, pool and ladder problem; filter state lives in the URL. */
export default function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const progress = useProgress();
  const searchRef = useRef<HTMLInputElement>(null);
  const status = (id: string) => statusOf(progress, id);
  const filters = parseFilters(params, KNOWN);
  const rows = sortProblems(filterProblems(problems, filters, status), filters.sort, filters.desc);
  const update = (patch: Partial<ProblemFilters>) => setParams(filtersToParams({ ...filters, ...patch }), { replace: true });

  useEffect(() => {
    if ((location.state as { focusSearch?: boolean } | null)?.focusSearch) searchRef.current?.focus();
  }, [location.state]);
  useHotkey('/', () => searchRef.current?.focus());

  return (
    <section className="page page--wide">
      <h1>Задачи</h1>
      <FilterBar filters={filters} onChange={update} searchRef={searchRef} />
      <p className="muted" role="status">Показано {rows.length} из {problems.length}</p>
      {rows.length === 0 ? (
        <div className="empty">
          <p>Ничего не найдено.</p>
          <button type="button" className="btn" onClick={() => update(DEFAULT_FILTERS)}>Сбросить фильтры</button>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th><span className="sr-only">Статус</span></th>
              <SortHeader label="ID" sortKey="id" filters={filters} onChange={update} />
              <th>Задача</th>
              <SortHeader label="Сложность" sortKey="difficulty" filters={filters} onChange={update} />
              <SortHeader label="Неделя" sortKey="week" filters={filters} onChange={update} />
              <SortHeader label="Дата" sortKey="date" filters={filters} onChange={update} />
              <th>Формат</th>
              <th>Паттерны</th>
              <th>G75</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><StatusDot status={status(p.id)} /></td>
                <td className="mono">{p.id}</td>
                <td>
                  <Link to={`/problems/${p.id}`}>{p.title ?? p.source.title}</Link>
                  <div className="muted small">
                    <SourceLink source={p.source} />
                    {!p.hasCard && <span className="tag">карточка готовится</span>}
                  </div>
                </td>
                <td><DifficultyBadge difficulty={p.source.difficulty} /></td>
                <td>{placeOf(p)}</td>
                <td>{p.date ? formatShort(p.date) : '—'}</td>
                <td>{p.format ? <FormatBadge format={p.format} /> : '—'}</td>
                <td className="small">{p.patterns.map(patternTitle).join(', ')}</td>
                <td>{p.grind75 ? 'да' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
