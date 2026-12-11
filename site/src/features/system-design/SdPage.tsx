import { useEffect, useLayoutEffect } from 'react';
import { useNavigationType, useSearchParams } from 'react-router';
import { roadmap, weekById } from '../../content';
import { sdExtraGroups, sdItems, sdItemsOfWeek, sdPlan, sdTopicTitle, sdTopicUsage } from '../../content/sd';
import type { SdWeek } from '../../content/types';
import {
  EMPTY_SD_FILTERS, filterSd, parseSdFilters, SD_LEVELS, sdFiltersToParams, sdFocusWeek, sdTally,
  type SdFilters, type SdTally,
} from '../../domain/sd';
import { STATUSES } from '../../domain/types';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { formatMinutes, formatRange, plural } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { SD_LEVEL_LABEL, SD_STATUS_LABEL } from '../../ui/labels';
import { SectionHeader } from '../../ui/Nav';
import { SdRow } from './SdRow';

const SD_WEEK_IDS = sdPlan.weeks.map((w) => w.id);
const tallyText = (t: SdTally) =>
  [t.mandatory.total && `обяз. ${t.mandatory.done}/${t.mandatory.total}`, t.extra.total && `доп. ${t.extra.done}/${t.extra.total}`]
    .filter(Boolean).join(' · ');

function TheoryTopics({ week }: { week: SdWeek }) {
  return (
    <ul className="sd-topics">
      {week.topics.map((t) => {
        const used = sdTopicUsage(t);
        return (
          <li key={t} className="sd-topic">
            <span className="sd-topic__title">{sdTopicTitle(t)}</span>
            <span className="mono sd-topic__id">{t}</span>
            <span className="t-small meta">{used ? `в ${used} ${plural(used, 'задаче', 'задачах', 'задачах')}` : 'пока ни в одной задаче'}</span>
            <span className="tag">конспект готовится</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Where the weeks view was left: Back from a card returns there instead of jumping to the current week. */
let savedScroll: number | null = null;

function WeeksView({ status, focus }: { status: (id: string) => ReturnType<typeof statusOf>; focus: string }) {
  const back = useNavigationType() === 'POP';
  // After Layout's scroll-to-top (a layout effect): Back restores the old place, any other way in opens the current week.
  useEffect(() => {
    if (back && savedScroll !== null) window.scrollTo(0, savedScroll);
    else document.getElementById(`sd-${focus}`)?.scrollIntoView?.({ block: 'start' });
  }, [focus, back]);
  // Read before the next page's Layout scrolls to the top.
  useLayoutEffect(() => () => { savedScroll = window.scrollY; }, []);
  const extra = sdItemsOfWeek('extra');
  return (
    <>
      {sdPlan.weeks.map((w) => {
        const week = weekById.get(w.id);
        const items = sdItemsOfWeek(w.id);
        const current = w.id === focus;
        return (
          <section
            key={w.id}
            id={`sd-${w.id}`}
            className={`sd-week${current ? ' is-current' : ''}`}
            aria-labelledby={`sd-${w.id}-h`}
            aria-current={current ? 'step' : undefined}
          >
            <SectionHeader id={`sd-${w.id}-h`} aside={items.length > 0 && <span className="mono t-small">{tallyText(sdTally(items, status))}</span>}>
              {w.id}{week && ` · ${formatRange(week.start, week.end)}`} · {w.focus}{current && ' · сейчас'}
            </SectionHeader>
            {w.note && <p className="t-small meta">{w.note}</p>}
            {w.topics.length > 0 && <TheoryTopics week={w} />}
            {items.map((i) => <SdRow key={i.id} item={i} status={status(i.id)} />)}
            {!items.length && !w.topics.length && <p className="muted">На этой неделе SD нет.</p>}
          </section>
        );
      })}
      {extra.length > 0 && (
        <section id="sd-extra" className={`sd-week${focus === 'extra' ? ' is-current' : ''}`} aria-labelledby="sd-extra-h">
          <SectionHeader id="sd-extra-h" aside={<span className="mono t-small">{tallyText(sdTally(extra, status))}</span>}>
            {sdPlan.extra.title} · {extra.length}
          </SectionHeader>
          <p className="t-small meta">{sdPlan.extra.note}</p>
          {sdExtraGroups.map((g) => (
            <div key={g.title} className="sd-group" role="group" aria-label={g.title}>
              <h3 className="t-label sd-group__title">{g.title} · {g.items.length}</h3>
              {g.items.map((i) => <SdRow key={i.id} item={i} status={status(i.id)} />)}
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function Select<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | null; options: readonly { value: T; label: string }[]; onChange: (v: T | null) => void;
}) {
  return (
    <label className="sd-filter">
      <span className="t-label">{label}</span>
      <select value={value ?? ''} onChange={(e) => onChange((e.target.value || null) as T | null)}>
        <option value="">все</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function ListView({ filters, onChange, status }: {
  filters: SdFilters; onChange: (f: SdFilters) => void; status: (id: string) => ReturnType<typeof statusOf>;
}) {
  const shown = filterSd(sdItems, filters, status);
  const set = (patch: Partial<SdFilters>) => onChange({ ...filters, ...patch });
  const active = JSON.stringify(filters) !== JSON.stringify(EMPTY_SD_FILTERS);
  return (
    <>
      <div className="sd-filters" role="search">
        <label className="search">
          <span className="sr-only">Поиск по названию и id</span>
          <input type="search" name="q" autoComplete="off" spellCheck={false} value={filters.q} placeholder="Поиск: chat, w07-d1…" onChange={(e) => set({ q: e.target.value })} />
        </label>
        <Select label="Неделя" value={filters.week} onChange={(week) => set({ week })}
          options={[...SD_WEEK_IDS.filter((w) => sdItemsOfWeek(w).length).map((w) => ({ value: w, label: w })), { value: 'extra' as const, label: 'доп.' }]} />
        <Select label="Тип" value={filters.level} onChange={(level) => set({ level })}
          options={SD_LEVELS.map((l) => ({ value: l, label: SD_LEVEL_LABEL[l] }))} />
        <Select label="Статус" value={filters.status} onChange={(s) => set({ status: s })}
          options={STATUSES.map((s) => ({ value: s, label: SD_STATUS_LABEL[s] }))} />
        {active && <button type="button" className="btn btn--link" onClick={() => onChange(EMPTY_SD_FILTERS)}>Сбросить всё</button>}
      </div>
      <p className="t-small meta" aria-live="polite">Показано {shown.length} из {sdItems.length}</p>
      {shown.map((i) => <SdRow key={i.id} item={i} status={status(i.id)} showWeek />)}
      {!shown.length && <p className="muted">Под фильтры ничего не подошло.</p>}
    </>
  );
}

/** TASK-006: the system design section. Its own plan W0–W14 on the roadmap's dates, outside the algorithm plan. */
export default function SdPage() {
  const progress = useProgress();
  const today = useToday();
  const [sp, setSp] = useSearchParams();
  const status = (id: string) => statusOf(progress, id);
  const list = sp.get('view') === 'list';
  // Same path, so Layout keeps the scroll of the weeks view: start the list from its top.
  useEffect(() => {
    if (list) window.scrollTo(0, 0);
  }, [list]);
  const filters = parseSdFilters(sp, SD_WEEK_IDS);
  const all = sdTally(sdItems, status);
  const mandatoryMinutes = sdItems.filter((i) => i.tier === 'mandatory').reduce((m, i) => m + i.timer, 0);

  return (
    <section className="page page--sd">
      <header className="page__head">
        <p className="t-label eyebrow">Отдельный план · W0–W14</p>
        <h1 className="t-h1">System design</h1>
        <p className="meta-line mono">
          <span>{tallyText(all)}</span>
          <span>{formatMinutes(mandatoryMinutes, { exact: true })} обязательных по таймеру</span>
        </p>
        <p className="t-small meta">Не входит в план алгоритмов, КТ и прогресс плана. Каждую неделю — обязательная задача, в W0–W5 ещё и теория; доп. задачи — отдельно, внизу.</p>
      </header>
      <div className="seg" role="group" aria-label="Вид">
        <button type="button" className="seg__btn" aria-pressed={!list} onClick={() => setSp({}, { replace: true })}>По неделям</button>
        <button type="button" className="seg__btn" aria-pressed={list} onClick={() => setSp({ view: 'list' }, { replace: true })}>
          Списком <span className="seg__n">{sdItems.length}</span>
        </button>
      </div>
      {list
        ? <ListView filters={filters} status={status} onChange={(f) => setSp(sdFiltersToParams(f), { replace: true })} />
        : <WeeksView status={status} focus={sdFocusWeek(roadmap, today)} />}
    </section>
  );
}
