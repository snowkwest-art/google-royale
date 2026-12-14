import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { roadmap, weekById } from '../../content';
import { sdById, sdGroupTitle, sdItems, sdTopicTitle, useSdCard } from '../../content/sd';
import type { SdCard, SdIndexItem } from '../../content/types';
import { algoWeekRef, sdNeighbours } from '../../domain/sd';
import type { Status } from '../../domain/types';
import { NOTE_MAX } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { CardSection } from '../../ui/CardSection';
import { formatRange } from '../../ui/format';
import { useHotkey } from '../../ui/hooks';
import { Html } from '../../ui/Html';
import { Icon } from '../../ui/Icon';
import { SD_LEVEL_LABEL, SD_OUTCOME_BUTTON, SD_STATUS_LABEL, SD_TIER_LABEL } from '../../ui/labels';
import { ContextBar, NotFound, type NavTarget } from '../../ui/Nav';
import { OutcomeSegment } from '../../ui/OutcomeSegment';
import { SectionToc, type TocItem } from '../../ui/SectionToc';
import { SolutionLock } from '../../ui/SolutionLock';
import { Timer } from '../../ui/Timer';

const WEEK_IDS = roadmap.weeks.map((w) => w.id);
const weekLabel = (item: SdIndexItem) => (item.week === 'extra' ? 'доп.' : item.week);

/** «W6 · 08.02–12.02 · обязательная» or «доп. · Бэкенд-классика». */
function eyebrowOf(item: SdIndexItem): string {
  if (item.week === 'extra') return [weekLabel(item), sdGroupTitle(item.id)].filter(Boolean).join(' · ');
  const week = weekById.get(item.week);
  return [weekLabel(item), week && formatRange(week.start, week.end), SD_TIER_LABEL[item.tier]].filter(Boolean).join(' · ');
}

const target = (p: SdIndexItem | null, hotkey: string, from: SdIndexItem): NavTarget | null =>
  p && { to: `/sd/${p.id}`, id: p.id, title: p.title, hotkey, crossing: p.week !== from.week ? weekLabel(p) : undefined };

/** The task's subsections always; the solution's only once it is open (closed, their ids are not on the page). */
function tocFor(card: SdCard, opened: boolean): TocItem[] {
  const sub = (h: SdCard['task']['toc'][number]): TocItem => ({ id: h.id, title: h.title, level: 3 });
  return [
    { id: 'sd-task', title: 'Задача' },
    ...card.task.toc.filter((h) => h.level === 3).map(sub),
    { id: 'sd-solution', title: opened ? 'Решение' : 'Решение · скрыто' },
    ...(opened ? card.solution.toc.filter((h) => h.level === 3).map(sub) : []),
  ];
}

function SdOutcome({ item }: { item: SdIndexItem }) {
  const pp = useProblemProgress(item.id);
  const attempts = pp?.attempts ?? [];
  const status: Status = attempts[attempts.length - 1]?.outcome ?? 'todo';
  return (
    <OutcomeSegment
      status={status}
      attempts={attempts}
      onOutcome={(o) => progressActions.setOutcome(item.id, o, null)}
      onUndo={() => progressActions.undoLastAttempt(item.id)}
      note={pp?.note ?? ''}
      noteMax={NOTE_MAX}
      onSaveNote={(text) => progressActions.setNote(item.id, text)}
      buttons={SD_OUTCOME_BUTTON}
      labels={SD_STATUS_LABEL}
      notice={<p className="t-small meta">Уверенно — уложился во время и закрыл чек-лист самопроверки.</p>}
    />
  );
}

function SdView({ item }: { item: SdIndexItem }) {
  const card = useSdCard(item.id); // suspends while the chunk loads
  const pp = useProblemProgress(item.id);
  const navigate = useNavigate();
  const { prev, next } = sdNeighbours(sdItems, item.id);
  const opened = pp?.reveal?.solution ?? false;
  const [asking, setAsking] = useState(false);
  // A stable array: SectionToc re-observes the headings only when the list really changes.
  const toc = useMemo(() => (card ? tocFor(card, opened) : []), [card, opened]);

  useHotkey('j', () => next && navigate(`/sd/${next.id}`));
  useHotkey('k', () => prev && navigate(`/sd/${prev.id}`));
  useHotkey('s', () => {
    if (opened) return;
    setAsking(true);
    document.getElementById('sd-solution')?.scrollIntoView?.({ block: 'start' });
  }, card !== null);

  if (!card) return <NotFound title="Карточка system design не найдена" />;
  return (
    <div className="page page--problem page--sd-card">
      <ContextBar
        crumbs={[
          { label: 'System design', to: '/sd' },
          { label: weekLabel(item), to: '/sd' },
          { label: item.id, mono: true },
        ]}
        prev={target(prev, 'k', item)}
        next={target(next, 'j', item)}
      />
      <div className="problem">
        <article className="problem__main">
          <header className="page__head">
            <p className="t-label eyebrow">{eyebrowOf(item)}</p>
            <h1 className="t-h1">{item.title}</h1>
            <p className="meta-line">
              <span className="tag">{SD_LEVEL_LABEL[item.level]}</span>
              <span><Icon name="timer" /> {item.timer} мин</span>
              <span className="mono" title={item.evidenceNote}>доверие {item.evidence}</span>
            </p>
            <p className="t-small meta">{item.evidenceNote}</p>
            <p className="chips-inline">
              {item.theory.map((t) => <Link key={t} className="chip" to={`/sd/topics/${t}`} title={t}>{sdTopicTitle(t)}</Link>)}
              {item.algorithms.map((a) => {
                const w = algoWeekRef(a, WEEK_IDS);
                return w
                  ? <Link key={a} className="chip" to={`/weeks/${w}`}>алгоритмы: {a}</Link>
                  : <span key={a} className="chip chip--static">алгоритмы: {a}</span>;
              })}
              {item.js.map((j) => <span key={j} className="chip chip--static">JS: {j}</span>)}
            </p>
          </header>
          <CardSection id="sd-task" title="Задача"><Html html={card.task.html} /></CardSection>
          <CardSection
            id="sd-solution"
            title="Решение"
            aside={opened && (
              <button type="button" className="btn btn--link" title="Закрыть решение для повторной тренировки" onClick={() => progressActions.resetReveal(item.id)}>
                Скрыть снова
              </button>
            )}
          >
            <SolutionLock
              opened={opened}
              onOpen={() => { progressActions.openSolution(item.id); setAsking(false); }}
              asking={asking}
              onCancel={() => setAsking(false)}
              text={`Решение скрыто. Сначала ${item.timer} минут вслух по таймеру, потом откройте его и пройдите чек-лист.`}
            >
              <Html html={card.solution.html} />
            </SolutionLock>
          </CardSection>
        </article>
        <aside className="rail" aria-label="Сессия">
          <section className="rail__block" aria-labelledby="timer-title">
            <h2 id="timer-title" className="t-label">Таймер</h2>
            <Timer minutes={item.timer} hotkey />
          </section>
          <SdOutcome item={item} />
          <section className="rail__block rail__block--toc">
            <SectionToc items={toc} />
          </section>
        </aside>
      </div>
    </div>
  );
}

/** TASK-006: one design task. Keyed by id, so the timer and the note reset when moving to another card. */
export default function SdCardPage() {
  const { id = '' } = useParams();
  const item = sdById.get(id);
  if (!item) return <NotFound title="Задача system design не найдена" />;
  return <SdView key={item.id} item={item} />;
}
