import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ladderLevelTitle, patternTitle, phaseTitle, problemById, problems } from '../../content';
import { useProblemCard } from '../../content/hooks';
import type { ProblemCard, ProblemIndexItem } from '../../content/types';
import { neighbours } from '../../domain/selectors';
import type { Reveal } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { DifficultyBadge, FormatBadge, PatternChip, SourceLink } from '../../ui/Badges';
import { CodeBlock } from '../../ui/CodeBlock';
import { formatDay } from '../../ui/format';
import { useHotkey } from '../../ui/hooks';
import { Html } from '../../ui/Html';
import { Breadcrumbs, NotFound, PrevNext, type Crumb } from '../../ui/Nav';
import { SectionToc, type TocItem } from '../../ui/SectionToc';
import { Timer } from '../../ui/Timer';
import { OutcomePanel } from './OutcomePanel';
import { FollowUps, HintsStepper, SolutionSpoiler } from './Reveal';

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

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="card-section" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {children}
    </section>
  );
}

function CardBody({ card, id, reveal }: { card: ProblemCard; id: string; reveal: Reveal | null }) {
  return (
    <>
      <pre className="signature"><code>{card.frontmatter.signature}</code></pre>
      <Section id="sec-statement" title="Условие"><Html html={card.html.statement} /></Section>
      <Section id="sec-examples" title="Примеры"><Html html={card.html.examples} /></Section>
      <Section id="sec-constraints" title="Ограничения"><Html html={card.html.constraints} /></Section>
      {card.starter !== null && card.starterHtml !== null && (
        <Section id="sec-starter" title="Стартовый код"><CodeBlock code={card.starter} html={card.starterHtml} /></Section>
      )}
      <Section id="sec-hints" title="Подсказки">
        <HintsStepper hints={card.hints} opened={reveal?.hints ?? 0} onOpenNext={() => progressActions.openNextHint(id)} />
      </Section>
      <Section id="sec-solution" title="Решение">
        <SolutionSpoiler opened={reveal?.solution ?? false} onOpen={() => progressActions.openSolution(id)}>
          <Html html={card.html.solution} />
          <h3>Почему работает</h3>
          <Html html={card.html.whyItWorks} />
          <h3>Сложность</h3>
          <Html html={card.html.complexity} />
          <h3>Частые ошибки</h3>
          <Html html={card.html.commonMistakes} />
        </SolutionSpoiler>
        {reveal && (
          <button type="button" className="btn btn--link" onClick={() => progressActions.resetReveal(id)}>
            Скрыть подсказки и решение снова
          </button>
        )}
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

function crumbsFor(item: ProblemIndexItem): Crumb[] {
  if (item.kind === 'ladder') {
    const pattern = item.patterns[0];
    return [
      { label: 'Паттерны', to: '/patterns' },
      { label: patternTitle(pattern), to: `/patterns/${pattern}` },
      { label: item.id },
    ];
  }
  if (item.kind === 'pool') {
    return [{ label: 'Задачи', to: '/problems' }, { label: `Пул ${item.poolLevel}`, to: `/problems?scope=pool-${item.poolLevel}` }, { label: item.id }];
  }
  return [
    { label: `Фаза ${item.phase} · ${phaseTitle(item.phase ?? 0)}`, to: '/roadmap' },
    { label: item.week ?? '', to: `/weeks/${item.week}` },
    { label: item.id },
  ];
}

function ProblemView({ item }: { item: ProblemIndexItem }) {
  const card = useProblemCard(item.id); // suspends while the chunk loads
  const pp = useProblemProgress(item.id);
  const navigate = useNavigate();
  const { prev, next } = neighbours(problems, item.id);

  useHotkey('j', () => next && navigate(`/problems/${next.id}`));
  useHotkey('k', () => prev && navigate(`/problems/${prev.id}`));
  useHotkey('h', () => progressActions.openNextHint(item.id), card !== null);
  useHotkey('s', () => {
    if (window.confirm('Показать решение?')) progressActions.openSolution(item.id);
  }, card !== null);

  const title = card?.frontmatter.title ?? item.title ?? item.source.title;
  const prerequisites = card && 'prerequisites' in card.frontmatter ? card.frontmatter.prerequisites : [];
  // Skipping a ladder step marks nothing: it just moves on (to the pattern after the last step).
  const skip = () => navigate(next ? `/problems/${next.id}` : `/patterns/${item.patterns[0]}`);
  return (
    <div className="problem">
      <article className="problem__main">
        <Breadcrumbs items={crumbsFor(item)} />
        <PrevNext
          prev={prev ? { to: `/problems/${prev.id}`, label: prev.id } : null}
          next={next ? { to: `/problems/${next.id}`, label: next.id } : null}
        />
        <header className="page__head">
          <h1>{title}</h1>
          <p className="meta">
            <SourceLink source={item.source} />{' '}
            <DifficultyBadge difficulty={item.source.difficulty} />{' '}
            {item.level !== null && <span className="tag">ступени · {ladderLevelTitle(item.level)}</span>}{' '}
            {item.format && <FormatBadge format={item.format} />}{' '}
            {item.timer_minutes && <span className="muted">{item.timer_minutes} мин</span>}{' '}
            {item.date && <span className="muted">{formatDay(item.date)}</span>}
          </p>
          <p className="chips-inline">
            {item.patterns.map((p) => <PatternChip key={p} id={p} title={patternTitle(p)} />)}
            {prerequisites.length > 0 && (
              <span className="muted small"> пререквизиты: {prerequisites.map(patternTitle).join(', ')}</span>
            )}
          </p>
        </header>
        {card ? (
          <CardBody card={card} id={item.id} reveal={pp?.reveal ?? null} />
        ) : (
          <section className="panel">
            <h2>Карточка готовится</h2>
            <p>Условие, подсказки и разбор появятся позже. Пока решайте на оригинале:</p>
            <SourceLink source={item.source} />
          </section>
        )}
      </article>
      <aside className="problem__aside">
        {card && <SectionToc items={tocFor(card)} />}
        {item.timer_minutes && (
          <section className="panel">
            <h2>Таймер</h2>
            <Timer minutes={item.timer_minutes} hotkey />
          </section>
        )}
        <OutcomePanel item={item} />
        {item.kind === 'ladder' && (
          <section className="panel">
            <h2>Ступень по желанию</h2>
            <p className="muted small">Пропуск ничего не отмечает: задача останется «не начата».</p>
            <button type="button" className="btn" onClick={skip}>Пропустить</button>
          </section>
        )}
      </aside>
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
