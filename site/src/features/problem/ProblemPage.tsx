import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ladderLevelTitle, patternTitle, problemById, problems } from '../../content';
import { useProblemCard } from '../../content/hooks';
import type { ProblemCard, ProblemIndexItem } from '../../content/types';
import { neighbours } from '../../domain/selectors';
import type { Reveal } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { DifficultyBadge, FormatBadge, Kbd, PatternChip, SourceLink } from '../../ui/Badges';
import { CodeBlock } from '../../ui/CodeBlock';
import { dayKey } from '../../domain/calendar';
import { formatShort } from '../../ui/format';
import { useHotkey } from '../../ui/hooks';
import { Html } from '../../ui/Html';
import { Icon } from '../../ui/Icon';
import { DAY_LABEL, FORMAT_LABEL } from '../../ui/labels';
import { ContextBar, NotFound } from '../../ui/Nav';
import { SectionToc, type TocItem } from '../../ui/SectionToc';
import { Timer } from '../../ui/Timer';
import { OutcomePanel } from './OutcomePanel';
import { crumbsFor, target } from './crumbs';
import { FollowUps, HintsStepper, SolutionContent, SolutionSpoiler } from './Reveal';

/** Table of contents: a ladder step or a problem.md-only card has no starter, follow-ups or checklist. */
function tocFor(card: ProblemCard): TocItem[] {
  return [
    { id: 'sec-statement', title: 'Условие' },
    { id: 'sec-examples', title: 'Примеры' },
    { id: 'sec-constraints', title: 'Ограничения' },
    ...(card.starter !== null ? [{ id: 'sec-starter', title: 'Стартовый код' }] : []),
    { id: 'sec-hints', title: 'Подсказки' },
    { id: 'sec-solution', title: 'Решение' },
    ...(card.followUps.length ? [{ id: 'sec-followups', title: 'Follow-ups' }] : []),
    ...(card.checklist !== null ? [{ id: 'sec-checklist', title: 'Чек-лист перерешивания' }] : []),
  ];
}

function Section({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="card-section" aria-labelledby={`${id}-h`}>
      <div className="card-section__head">
        <h2 id={`${id}-h`} className="t-h2">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function CardBody({ card, id, reveal, asking, onCancelAsk }: {
  card: ProblemCard; id: string; reveal: Reveal | null; asking: boolean; onCancelAsk: () => void;
}) {
  return (
    <>
      <pre className="signature"><code>{card.frontmatter.signature}</code></pre>
      <Section id="sec-statement" title="Условие"><Html html={card.html.statement} /></Section>
      <Section id="sec-examples" title="Примеры"><Html html={card.html.examples} /></Section>
      <Section id="sec-constraints" title="Ограничения"><Html html={card.html.constraints} /></Section>
      {card.starter !== null && card.starterHtml !== null && (
        <Section id="sec-starter" title="Стартовый код"><CodeBlock code={card.starter} html={card.starterHtml} /></Section>
      )}
      <Section
        id="sec-hints"
        title="Подсказки"
        aside={reveal && (
          <button type="button" className="btn btn--link" title="Скрыть открытые подсказки и решение" onClick={() => progressActions.resetReveal(id)}>
            Скрыть снова
          </button>
        )}
      >
        <HintsStepper hints={card.hints} opened={reveal?.hints ?? 0} onOpenNext={() => progressActions.openNextHint(id)} />
      </Section>
      <Section id="sec-solution" title="Решение">
        <SolutionSpoiler
          opened={reveal?.solution ?? false}
          onOpen={() => { progressActions.openSolution(id); onCancelAsk(); }}
          asking={asking}
          onCancel={onCancelAsk}
        >
          <SolutionContent card={card} />
        </SolutionSpoiler>
      </Section>
      {card.followUps.length > 0 && (
        <Section id="sec-followups" title="Follow-ups"><FollowUps items={card.followUps} /></Section>
      )}
      {card.checklist !== null && (
        <Section id="sec-checklist" title="Чек-лист перерешивания"><Html html={card.checklist} /></Section>
      )}
    </>
  );
}

/** «Пн 04.01 · W1 · соло» for a plan problem, «Пул 2» or «Ступени · Лёгкие» otherwise (E-01). */
function eyebrowOf(item: ProblemIndexItem): string {
  if (item.kind === 'ladder') return `Ступени · ${ladderLevelTitle(item.level ?? 0)}`;
  if (item.kind === 'pool') return `Пул ${item.poolLevel}`;
  const key = item.date ? dayKey(item.date) : null;
  return [item.date && `${key ? DAY_LABEL[key] : ''} ${formatShort(item.date)}`.trim(), item.week, item.format && FORMAT_LABEL[item.format]]
    .filter(Boolean)
    .join(' · ');
}

function ProblemView({ item }: { item: ProblemIndexItem }) {
  const card = useProblemCard(item.id); // suspends while the chunk loads
  const pp = useProblemProgress(item.id);
  const navigate = useNavigate();
  const { prev, next } = neighbours(problems, item.id);

  useHotkey('j', () => next && navigate(`/problems/${next.id}`));
  useHotkey('k', () => prev && navigate(`/problems/${prev.id}`));
  useHotkey('e', () => navigate(`/problems/${item.id}/solve`), item.hasTests);
  useHotkey('h', () => progressActions.openNextHint(item.id), card !== null);
  const [asking, setAsking] = useState(false);
  useHotkey('s', () => {
    if (pp?.reveal?.solution) return;
    setAsking(true);
    document.getElementById('sec-solution')?.scrollIntoView({ block: 'start' });
  }, card !== null);

  const title = card?.frontmatter.title ?? item.title ?? item.source.title;
  const prerequisites = card && 'prerequisites' in card.frontmatter ? card.frontmatter.prerequisites : [];
  // Skipping a ladder step marks nothing: it just moves on (to the pattern after the last step).
  const skip = () => navigate(next ? `/problems/${next.id}` : `/patterns/${item.patterns[0]}`);
  return (
    <div className="page page--problem">
      <ContextBar crumbs={crumbsFor(item)} prev={target(prev, 'k', item)} next={target(next, 'j', item)} />
      <div className="problem">
        <article className="problem__main">
          <header className="page__head">
            <p className="t-label eyebrow">{eyebrowOf(item)}</p>
            <h1 className="t-h1">{title}</h1>
            <p className="meta-line">
              <SourceLink source={item.source} />
              <DifficultyBadge difficulty={item.source.difficulty} />
              {item.level !== null && <span className="tag">ступени · {ladderLevelTitle(item.level)}</span>}
              {item.format && <FormatBadge format={item.format} />}
              {item.timer_minutes && <span><Icon name="timer" /> {item.timer_minutes} мин</span>}
            </p>
            <p className="chips-inline">
              {item.patterns.map((p) => <PatternChip key={p} id={p} title={patternTitle(p)} />)}
              {prerequisites.length > 0 && (
                <span className="t-small meta">после: {prerequisites.map(patternTitle).join(', ')}</span>
              )}
            </p>
          </header>
          {card ? (
            <CardBody card={card} id={item.id} reveal={pp?.reveal ?? null} asking={asking} onCancelAsk={() => setAsking(false)} />
          ) : (
            <section className="card">
              <h2 className="t-h2">Карточка готовится</h2>
              <p>Условие, подсказки и разбор появятся позже. Пока решайте на оригинале:</p>
              <SourceLink source={item.source} />
            </section>
          )}
        </article>
        <aside className="rail" aria-label="Сессия">
          {item.hasTests && (
            <section className="rail__block" aria-labelledby="solve-title">
              <h2 id="solve-title" className="t-label">Решать здесь</h2>
              <p className="t-small meta">Редактор, Run и Submit на тестах карточки <Kbd>e</Kbd></p>
              <Link className="btn btn--primary" to={`/problems/${item.id}/solve`}>Решать здесь</Link>
            </section>
          )}
          {item.timer_minutes && (
            <section className="rail__block" aria-labelledby="timer-title">
              <h2 id="timer-title" className="t-label">Таймер</h2>
              <Timer minutes={item.timer_minutes} hotkey />
            </section>
          )}
          <OutcomePanel item={item} />
          {card && (
            <section className="rail__block rail__block--toc">
              <SectionToc items={tocFor(card)} />
            </section>
          )}
          {item.kind === 'ladder' && (
            <section className="rail__block" aria-labelledby="skip-title">
              <h2 id="skip-title" className="t-label">Ступень по желанию</h2>
              <p className="t-small meta">Пропуск ничего не отмечает: задача останется «не начата».</p>
              <button type="button" className="btn" onClick={skip}>Пропустить</button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

/** FR-009 – FR-012. Keyed by id, so the timer and the note reset when moving to another problem. */
export default function ProblemPage() {
  const { id = '' } = useParams();
  const item = problemById.get(id);
  if (!item) return <NotFound title="Задача не найдена" />;
  return <ProblemView key={item.id} item={item} />;
}
