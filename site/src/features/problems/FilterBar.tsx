import type { RefObject } from 'react';
import { patternTitle, roadmap } from '../../content';
import { DEFAULT_FILTERS, DIFFICULTIES, FORMATS, SCOPES, type ProblemFilters } from '../../domain/selectors';
import { STATUSES } from '../../domain/types';
import { FORMAT_LABEL, SCOPE_LABEL, STATUS_LABEL } from '../../ui/labels';

interface Option { value: string; label: string }

function ChipGroup({ legend, options, selected, onChange }: {
  legend: string; options: Option[]; selected: string[]; onChange: (next: string[]) => void;
}) {
  return (
    <fieldset className="chips">
      <legend>{legend}</legend>
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            className="chip"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
          >
            {o.label}
          </button>
        );
      })}
    </fieldset>
  );
}

/** Tri-state yes / no / any as two chips. */
function YesNo({ legend, value, onChange }: { legend: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <fieldset className="chips">
      <legend>{legend}</legend>
      <button type="button" className="chip" aria-pressed={value === true} onClick={() => onChange(value === true ? null : true)}>да</button>
      <button type="button" className="chip" aria-pressed={value === false} onClick={() => onChange(value === false ? null : false)}>нет</button>
    </fieldset>
  );
}

const opts = (values: readonly string[], label: (v: string) => string = (v) => v): Option[] =>
  values.map((value) => ({ value, label: label(value) }));

export function FilterBar({ filters, onChange, searchRef }: {
  filters: ProblemFilters;
  onChange: (patch: Partial<ProblemFilters>) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="filters">
      <label className="search">
        <span>Поиск</span>
        <input
          ref={searchRef}
          type="search"
          value={filters.q}
          placeholder="например, two sum или w02-04…"
          onChange={(e) => onChange({ q: e.target.value })}
        />
      </label>
      <ChipGroup legend="Фаза" options={opts(['1', '2', '3', '4'])} selected={filters.phase} onChange={(phase) => onChange({ phase })} />
      <ChipGroup legend="Неделя" options={opts(roadmap.weeks.map((w) => w.id))} selected={filters.week} onChange={(week) => onChange({ week })} />
      <ChipGroup legend="Паттерн" options={opts(roadmap.patterns.map((p) => p.id), patternTitle)} selected={filters.pattern} onChange={(pattern) => onChange({ pattern })} />
      <ChipGroup legend="Формат" options={opts(FORMATS, (v) => FORMAT_LABEL[v as keyof typeof FORMAT_LABEL])} selected={filters.format} onChange={(v) => onChange({ format: v as ProblemFilters['format'] })} />
      <ChipGroup legend="Сложность" options={opts(DIFFICULTIES)} selected={filters.difficulty} onChange={(v) => onChange({ difficulty: v as ProblemFilters['difficulty'] })} />
      <ChipGroup legend="Статус" options={opts(STATUSES, (v) => STATUS_LABEL[v as keyof typeof STATUS_LABEL])} selected={filters.status} onChange={(v) => onChange({ status: v as ProblemFilters['status'] })} />
      <ChipGroup legend="План / пул / ступени" options={opts(SCOPES, (v) => SCOPE_LABEL[v as keyof typeof SCOPE_LABEL])} selected={filters.scope} onChange={(v) => onChange({ scope: v as ProblemFilters['scope'] })} />
      <YesNo legend="Grind 75" value={filters.grind75} onChange={(grind75) => onChange({ grind75 })} />
      <YesNo legend="Есть карточка" value={filters.card} onChange={(card) => onChange({ card })} />
      <button type="button" className="btn" onClick={() => onChange({ ...DEFAULT_FILTERS, sort: filters.sort, desc: filters.desc })}>
        Сбросить фильтры
      </button>
    </div>
  );
}
