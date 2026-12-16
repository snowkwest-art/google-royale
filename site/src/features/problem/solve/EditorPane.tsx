import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { parseSignature } from '../../../domain/customCases';
import { starterHash } from '../../../domain/starterHash';
import { MAX_SOLUTIONS, exceedsDraftLimit } from '../../../progress/codeSchema';
import { codeActions, useProblemCode } from '../../../progress/codeStore';
import { Kbd } from '../../../ui/Badges';
import { ResultView, RunAnnouncer } from './ResultView';
import { SolveToolbar } from './SolveToolbar';
import { SplitPane } from './SplitPane';
import { StarterNotice } from './StarterNotice';
import { TestsPanel, type PanelTab } from './TestsPanel';
import { useCustomCases } from './useCustomCases';
import { useRun } from './useRun';
import { useSolveHotkeys } from './useSolveHotkeys';
import type { DraftActions } from './useDraftActions';
import { useTests } from './useTests';

// CodeMirror is the heavy part: its own chunk inside the solve route's chunk.
const CodeEditor = lazy(() => import('./editor/CodeEditor'));

interface Props {
  item: ProblemIndexItem;
  card: ProblemCard;
  /** Share (0..1) of the height taken by the tests panel. */
  testsShare: number;
  onTestsShare(share: number): void;
  /** Reset / open a solution / undo, shared with the «Решения» tab of the left pane. */
  actions: DraftActions;
}

/** Right pane. The editor shows the user's draft, or a copy of the starter code until the first edit (D5). */
export function EditorPane({ item, card, testsShare, onTestsShare, actions }: Props) {
  const starter = card.starter ?? '';
  const hash = useMemo(() => starterHash(starter), [starter]);
  const record = useProblemCode(item.id);
  const { undo, clearUndo, trackUnsaved, reset, restore } = actions;
  const code = record?.draft ?? starter;
  const signature = useMemo(() => parseSignature(card.frontmatter.signature), [card]);
  const isClass = 'class' in card.frontmatter && Boolean(card.frontmatter.class);
  const tests = useTests(item.id);
  const custom = useCustomCases(item.id, hash, signature, isClass, tests && 'io' in tests ? (tests.io?.args ?? []) : []);
  const [tab, setTab] = useState<PanelTab>('cases');
  const solutions = record?.solutions ?? [];
  const starterChanged = record !== null && record.draft !== null && record.starterHash !== hash;

  const { running, report, ranCode, solutionOutcome, start } = useRun(item.id, hash, starter);
  const runButton = useRef<HTMLButtonElement>(null);
  const go = (mode: 'run' | 'submit') => {
    if (running || (mode === 'run' && custom.invalid)) return;
    setTab('result');
    void start(mode, code, custom.cases);
  };
  useSolveHotkeys({ onRun: () => go('run'), onSubmit: () => go('submit') });
  // Opening a solution warns when it would replace an accepted Submit that the full list did not keep (m19).
  useEffect(() => trackUnsaved(solutionOutcome === 'full' ? ranCode : null), [trackUnsaved, solutionOutcome, ranCode]);
  const listFull = solutionOutcome === 'full';
  // Shown while the code is still the one that was refused; an edit or a deletion makes it stale (m18).
  const showFullNotice = listFull && solutions.length >= MAX_SOLUTIONS && ranCode === code;
  // The line of a syntax error is only meaningful for the code it was reported for.
  const errorLine = report?.loadError?.kind === 'syntax' && ranCode === code ? report.loadError.line : null;

  return (
    <section className="ed" aria-label="Редактор">
      <SolveToolbar
        item={item} card={card} canReset={record?.draft != null} onReset={reset}
        undo={undo} onUndo={restore}
      />
      {starterChanged && (
        <StarterNotice starter={starter} onReset={reset} onHide={() => codeActions.acknowledgeStarter(item.id, hash)} />
      )}
      {exceedsDraftLimit(record?.draft) && (
        <div role="status" aria-label="Черновик слишком большой" className="ed__notice">
          <p>Код длиннее 100 000 символов: он остаётся в редакторе, но не сохраняется. Сократите его или скопируйте себе.</p>
        </div>
      )}
      {showFullNotice && (
        // Not a live region: it appears together with its text and would not be read. RunAnnouncer says it.
        <div className="ed__notice">
          <p>
            Принято, но не сохранено: у задачи уже {MAX_SOLUTIONS} решений. Удалите одно в «Решения ({solutions.length})», и
            следующий принятый Submit сохранится.
          </p>
        </div>
      )}
      <div className="ed__split">
        <SplitPane
          orientation="vertical"
          ratio={1 - testsShare}
          min={0.3}
          max={0.85}
          label="Высота панели тестов"
          onRatio={(r) => onTestsShare(1 - r)}
          onReset={() => onTestsShare(0.35)}
          first={
            <div className="ed__code">
              <Suspense fallback={<p className="meta ed__loading">Загрузка редактора…</p>}>
                <CodeEditor
                  value={code}
                  ariaLabel="Код решения"
                  onChange={(text) => {
                    clearUndo();
                    codeActions.setDraft(item.id, text, hash, starter);
                  }}
                  errorLine={errorLine}
                  onEscape={() => runButton.current?.focus()}
                />
              </Suspense>
            </div>
          }
          second={
            <TestsPanel
              tab={tab}
              onTab={setTab}
              tests={tests}
              signature={signature}
              custom={custom}
              result={<ResultView report={report} running={running} />}
            />
          }
        />
      </div>
      <RunAnnouncer report={report} running={running} note={listFull ? 'Список решений заполнен, этот код не сохранён' : undefined} />
      <div className="ed__run">
        <button ref={runButton} type="button" className="btn" disabled={running !== null || custom.invalid} aria-keyshortcuts="Control+' Meta+'" onClick={() => go('run')}>
          Run <Kbd>Ctrl + '</Kbd>
        </button>
        <span className="ed__submit">
          <button type="button" className="btn btn--primary" disabled={running !== null} aria-keyshortcuts="Control+Enter Meta+Enter" onClick={() => go('submit')}>
            Submit <Kbd>Ctrl + Enter</Kbd>
          </button>
          <span className="t-small meta">свои тесты не входят</span>
        </span>
        {custom.invalid && <span className="error t-small">Исправьте свой кейс, чтобы запустить Run</span>}
        <span className="t-small meta ed__tip">Esc — выйти из редактора · Tab — отступ</span>
      </div>
    </section>
  );
}
