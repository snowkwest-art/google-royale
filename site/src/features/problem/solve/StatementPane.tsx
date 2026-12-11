import { memo, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { patternTitle } from '../../../content';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { starterHash } from '../../../domain/starterHash';
import { useSolutions } from '../../../progress/codeStore';
import type { Solution } from '../../../progress/codeSchema';
import { progressActions, useProblemProgress } from '../../../progress/store';
import { DifficultyBadge, PatternChip, SourceLink } from '../../../ui/Badges';
import { useHotkey } from '../../../ui/hooks';
import { Html } from '../../../ui/Html';
import { SolutionLock } from '../../../ui/SolutionLock';
import { FollowUps, HintsStepper, SolutionContent } from '../Reveal';
import { SolutionsTab } from './SolutionsTab';

type Tab = 'statement' | 'hints' | 'solution' | 'followups' | 'solutions';

/** Left pane: the statement, hints, the write-up and the user's accepted solutions. Opening a hint or the solution counts exactly as on the reading page. */
interface Props {
  item: ProblemIndexItem;
  card: ProblemCard;
  onOpenSolution(solution: Solution): void;
  onDeleteSolution(solution: Solution): boolean;
}

/**
 * Memoised and subscribed only to the solutions: typing in the editor rewrites the draft, not this pane's inputs, so the
 * statement is not re-rendered per keystroke.
 */
export const StatementPane = memo(function StatementPane({ item, card, onOpenSolution, onDeleteSolution }: Props) {
  const [tab, setTab] = useState<Tab>('statement');
  const [asking, setAsking] = useState(false);
  const reveal = useProblemProgress(item.id)?.reveal ?? null;
  const solutions = useSolutions(item.id);
  const hash = useMemo(() => starterHash(card.starter ?? ''), [card.starter]);
  // Ladder steps have neither follow-ups nor a checklist. «Решения» stays last.
  const hasMore = card.followUps.length > 0 || card.checklist !== null;
  const tabs: [Tab, string][] = [
    ['statement', 'Условие'], ['hints', 'Подсказки'], ['solution', 'Разбор'],
    ...(hasMore ? [['followups', 'Follow-ups'] as [Tab, string]] : []),
    ['solutions', `Решения (${solutions.length})`],
  ];
  const tablist = useRef<HTMLDivElement>(null);

  // WAI-ARIA tabs: one tab stop, arrows / Home / End move and activate.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; // Alt+←/→ is browser history
    const i = tabs.findIndex(([id]) => id === tab);
    const to = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setTab(tabs[to][0]);
    tablist.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  };

  useHotkey('h', () => {
    setTab('hints');
    progressActions.openNextHint(item.id);
  });
  useHotkey('s', () => {
    if (reveal?.solution) return;
    setTab('solution');
    setAsking(true);
  });

  return (
    <section className="stmt" aria-label="Условие">
      <header className="stmt__head">
        <h1 className="t-h2">{card.frontmatter.title}</h1>
        <p className="meta-line">
          <SourceLink source={item.source} />
          <DifficultyBadge difficulty={item.source.difficulty} />
          <Link to={`/problems/${item.id}`}>Полная карточка</Link>
        </p>
        <p className="chips-inline">
          {item.patterns.map((p) => <PatternChip key={p} id={p} title={patternTitle(p)} />)}
        </p>
      </header>
      <div ref={tablist} role="tablist" aria-label="Разделы условия" className="tabs" onKeyDown={onKeyDown}>
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`stmt-tab-${id}`} aria-selected={tab === id} aria-controls="stmt-panel" tabIndex={tab === id ? 0 : -1} className="tabs__tab" onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="stmt-panel" aria-labelledby={`stmt-tab-${tab}`} className="stmt__body">
        {tab === 'statement' && (
          <>
            <pre className="signature"><code>{card.frontmatter.signature}</code></pre>
            <Html html={card.html.statement} />
            <h2 className="t-label stmt__sub">Примеры</h2>
            <Html html={card.html.examples} />
            <h2 className="t-label stmt__sub">Ограничения</h2>
            <Html html={card.html.constraints} />
          </>
        )}
        {tab === 'hints' && (
          <HintsStepper hints={card.hints} opened={reveal?.hints ?? 0} onOpenNext={() => progressActions.openNextHint(item.id)} />
        )}
        {tab === 'solution' && (
          <SolutionLock
            opened={reveal?.solution ?? false}
            onOpen={() => { progressActions.openSolution(item.id); setAsking(false); }}
            asking={asking}
            onCancel={() => setAsking(false)}
          >
            <SolutionContent card={card} />
          </SolutionLock>
        )}
        {tab === 'followups' && (
          <>
            {card.followUps.length > 0 && <FollowUps items={card.followUps} />}
            {card.checklist !== null && (
              <>
                <h2 className="t-label stmt__sub">Чек-лист перерешивания</h2>
                <Html html={card.checklist} />
              </>
            )}
          </>
        )}
        {tab === 'solutions' && (
          <SolutionsTab solutions={solutions} starterHash={hash} onOpen={onOpenSolution} onDelete={onDeleteSolution} />
        )}
      </div>
    </section>
  );
});
