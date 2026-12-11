import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { problemById, problems } from '../../../content';
import { useProblemCard } from '../../../content/hooks';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { starterHash } from '../../../domain/starterHash';
import { neighbours } from '../../../domain/selectors';
import { settingsStore, useSettings } from '../../../progress/settings';
import { useHotkey } from '../../../ui/hooks';
import { ContextBar, NotFound } from '../../../ui/Nav';
import { crumbsFor, target } from '../crumbs';
import { EditorPane } from './EditorPane';
import { SplitPane } from './SplitPane';
import { StatementPane } from './StatementPane';
import { useDraftActions } from './useDraftActions';

/** The editor pane never gets narrower: below this the toolbar clips and the code is unreadable. */
const EDITOR_MIN_PX = 560;

/** Both panes share the draft actions: the «Решения» tab on the left opens code in the editor on the right. */
function SolveLayout({ item, card, split }: { item: ProblemIndexItem; card: ProblemCard; split: readonly [number, number] }) {
  const [leftShare, testsShare] = split;
  const actions = useDraftActions(item.id, useMemo(() => starterHash(card.starter ?? ''), [card.starter]));
  return (
    <SplitPane
      orientation="horizontal"
      ratio={leftShare}
      min={0.25}
      max={0.7}
      minSecondPx={EDITOR_MIN_PX}
      label="Ширина условия"
      onRatio={(r) => settingsStore.set({ solveSplit: [r, testsShare] })}
      onReset={() => settingsStore.set({ solveSplit: [0.42, testsShare] })}
      first={<StatementPane item={item} card={card} onOpenSolution={actions.openSolution} onDeleteSolution={actions.deleteSolution} />}
      second={
        <EditorPane
          item={item}
          card={card}
          actions={actions}
          testsShare={testsShare}
          onTestsShare={(s) => settingsStore.set({ solveSplit: [leftShare, s] })}
        />
      }
    />
  );
}

function SolveView({ item }: { item: ProblemIndexItem }) {
  const card = useProblemCard(item.id); // suspends while the chunk loads
  const settings = useSettings();
  const navigate = useNavigate();
  const { prev, next } = neighbours(problems, item.id);
  const go = (p: ProblemIndexItem | null) => p && navigate(p.hasTests ? `/problems/${p.id}/solve` : `/problems/${p.id}`);
  useHotkey('j', () => go(next));
  useHotkey('k', () => go(prev));

  // hasTests guarantees a starter (the build checks it); a card that failed to load falls back to the reading page.
  if (!card || card.starter === null) return <Navigate to={`/problems/${item.id}`} replace />;

  return (
    <div className="solve">
      <ContextBar crumbs={crumbsFor(item)} prev={target(prev, 'k', item, true)} next={target(next, 'j', item, true)} />
      <SolveLayout item={item} card={card} split={settings.solveSplit} />
    </div>
  );
}

/** #/problems/:id/solve. D3: only cards with tests.json have a solve mode; the rest go back to the reading page. */
export default function SolvePage() {
  const { id = '' } = useParams();
  const item = problemById.get(id);
  if (!item) return <NotFound title="Задача не найдена" />;
  if (!item.hasTests) return <Navigate to={`/problems/${id}`} replace />;
  return <SolveView key={item.id} item={item} />;
}
