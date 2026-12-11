import { useCallback, useEffect, useRef, useState } from 'react';
import { referenceLoaders, testsLoaders } from '../../../content/loaders';
import { todayISO } from '../../../domain/calendar';
import type { CustomCase } from '../../../domain/customCases';
import { isStarterText } from '../../../domain/starterHash';
import type { SolutionOutcome } from '../../../progress/codeActions';
import { codeActions, codeStore } from '../../../progress/codeStore';
import { startRun, type RunHandle } from './runner/client';
import type { RunMode, RunReport } from './runner/protocol';

interface RunState {
  running: RunMode | null; report: RunReport | null; ranCode: string | null;
  /** What the last accepted Submit did to the solution list (D6); null = it was not accepted, or not a Submit. */
  solutionOutcome: SolutionOutcome | null;
}

const failed = (mode: RunMode, message: string): RunReport => ({
  status: 'unavailable', mode, verdict: null, loadError: null, planned: [], entries: [],
  passed: 0, total: 0, ms: 0, at: new Date().toISOString(), message,
});

/**
 * Run / Submit of one problem. A Submit goes to gprep.code (lastSubmit, and a new solution when accepted) and nowhere else:
 * the attempt journal is the person's to write (ADR-010, D1).
 */
export function useRun(id: string, starterHash: string, starter: string) {
  const [state, setState] = useState<RunState>({ running: null, report: null, ranCode: null, solutionOutcome: null });
  const handle = useRef<RunHandle | null>(null);

  // Leaving the page (or the problem): stop the worker, save the draft at once, and forbid anything still pending
  // (the tests are being loaded, a result is on its way) from starting a run or writing a result afterwards.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      handle.current?.cancel();
      codeStore.flush();
    };
  }, [id]);

  const start = useCallback(async (mode: RunMode, code: string, custom: CustomCase[]) => {
    handle.current?.cancel();
    handle.current = null;
    setState((s) => ({ ...s, running: mode, solutionOutcome: null }));
    let report: RunReport;
    try {
      const tests = await testsLoaders.get(id)!();
      const needsReference = mode === 'run' && custom.some((c) => c.expected === undefined);
      const reference = needsReference ? await referenceLoaders.get(id)?.() : undefined;
      if (!alive.current) return;
      const run = startRun({ code, tests, mode, custom, reference });
      handle.current = run;
      report = await run.result;
      handle.current = null;
    } catch (err) {
      report = failed(mode, `не удалось загрузить тесты: ${String(err)}`);
    }
    if (!alive.current) return;
    let solutionOutcome: SolutionOutcome | null = null;
    if (mode === 'submit' && report.status === 'done' && report.verdict) {
      solutionOutcome = codeActions.recordSubmit(
        id,
        { at: report.at, date: todayISO(), passed: report.passed, total: report.total, verdict: report.verdict },
        report.verdict === 'accepted' && !isStarterText(code, starter) ? { code, at: report.at, starterHash } : null,
      );
    }
    setState({ running: null, report, ranCode: code, solutionOutcome });
  }, [id, starterHash, starter]);

  return { ...state, start };
}
