import { describe, expect, it } from 'vitest';
import type { TestsFile } from '../../../../content/types';
import { WATCHDOG, buildReport, startRun, type WorkerLike } from './client';
import { execute } from './execute';
import type { RunRequest, WorkerMessage } from './protocol';
import { importFromData } from './testkit';

const tests: TestsFile = {
  function: 'double', compare: 'exact',
  cases: [
    { name: 'a', example: true, args: [1], expected: 2 },
    { name: 'b', example: true, args: [2], expected: 4 },
    { name: 'perf', perf: true, timeLimitMs: 50, args: [3], expected: 6 },
  ],
};
const good = 'export function double(x) { return x * 2; }';
const req = (mode: 'run' | 'submit' = 'submit', code = good): RunRequest => ({ code, tests, mode, custom: [] });
const FAST = { bootMs: 3000, loadMs: 150, caseMs: 150, perfFactor: 4, totalMs: 3000 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A worker that runs `execute` for real, but may "hang" (go silent for good) when a given case starts. */
function fakeWorker(hangOn: number | null = null): WorkerLike & { dead: boolean } {
  const w: WorkerLike & { dead: boolean } = {
    dead: false, onmessage: null, onerror: null,
    terminate() { w.dead = true; },
    postMessage(request) {
      queueMicrotask(() => {
        void execute(request, {
          importModule: importFromData,
          post: (m: WorkerMessage) => {
            if (w.dead) return;
            w.onmessage?.({ data: m });
            if (m.type === 'case-start' && m.i === hangOn) w.dead = true;
          },
        });
      });
    },
  };
  return w;
}

describe('startRun', () => {
  it('collects a full run and terminates the worker', async () => {
    const w = fakeWorker();
    const report = await startRun(req(), { createWorker: () => w, watchdog: FAST }).result;
    expect(report).toMatchObject({ status: 'done', verdict: 'accepted', passed: 3, total: 3 });
    expect(w.dead).toBe(true);
  });

  it('aborts a hung plain case after caseMs and keeps the earlier results', async () => {
    const report = await startRun(req(), { createWorker: () => fakeWorker(1), watchdog: FAST }).result;
    expect(report.entries[0]?.ok).toBe(true);
    expect(report.entries[1]).toMatchObject({ ok: false, tle: true, name: 'b' });
    expect(report.entries[2]).toBeNull(); // never started
    expect(report.verdict).toBe('tle');
    expect(report.passed).toBe(1);
  });

  it('gives a perf case timeLimitMs x perfFactor, not the plain limit', async () => {
    const t0 = performance.now();
    const report = await startRun(req(), { createWorker: () => fakeWorker(2), watchdog: { ...FAST, caseMs: 1500 } }).result;
    const elapsed = performance.now() - t0;
    expect(report.entries[2]).toMatchObject({ tle: true, perf: true });
    expect(elapsed).toBeGreaterThanOrEqual(190); // 50 ms x 4
    expect(elapsed).toBeLessThan(1200); // well before the plain 1500 ms
  });

  it('aborts code that hangs while loading (a top-level loop)', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => w.onmessage?.({ data: { type: 'start' } })); // starts, then never answers
    const report = await startRun(req(), { createWorker: () => w, watchdog: FAST }).result;
    expect(report).toMatchObject({ verdict: 'tle', loadError: { kind: 'timeout' } });
  });

  it('caps the whole run even when every case stays within its own limit', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => {
      w.onmessage?.({ data: { type: 'start' } });
      let i = 0;
      const tick = () => {
        if (w.dead) return;
        w.onmessage?.({ data: { type: 'case-start', i: i++ % 3 } });
        setTimeout(tick, 60);
      };
      tick();
    });
    const t0 = performance.now();
    const report = await startRun(req(), { createWorker: () => w, watchdog: { ...FAST, totalMs: 400, loadMs: 5000 } }).result;
    expect(report.verdict).toBe('tle');
    expect(performance.now() - t0).toBeLessThan(1500);
  });

  it('a total-limit trip between cases is a time limit, not «code did not load»', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => {
      w.onmessage?.({ data: { type: 'start' } });
      w.onmessage?.({ data: { type: 'case-start', i: 0 } });
      w.onmessage?.({ data: { type: 'case', i: 0, entry: { name: 'a', source: 'card', perf: false, ok: true, ms: 1, logs: [], logsTruncated: false } } });
      // silence between cases: the next case-start never comes
    });
    const report = await startRun(req(), { createWorker: () => w, watchdog: { ...FAST, totalMs: 300, loadMs: 5000, caseMs: 5000 } }).result;
    expect(report.loadError).toBeNull();
    expect(report.verdict).toBe('tle');
    expect(report.entries[0]).toMatchObject({ ok: true });
    expect(report.entries[1]).toMatchObject({ tle: true, error: expect.stringContaining('весь прогон') });
    expect(JSON.stringify(report)).not.toContain('не загрузился');
  });

  it('reports the worker as unavailable when it cannot be created', async () => {
    const report = await startRun(req(), { createWorker: () => { throw new Error('no worker'); } }).result;
    expect(report).toMatchObject({ status: 'unavailable', message: 'Error: no worker' });
  });

  it('reports unavailable when the worker script fails before saying anything', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => w.onerror?.({ message: 'blocked' }));
    const report = await startRun(req(), { createWorker: () => w, watchdog: FAST }).result;
    expect(report).toMatchObject({ status: 'unavailable', message: 'blocked' });
  });

  it('cancel() stops the worker and the result never settles', async () => {
    const w = fakeWorker(0);
    const handle = startRun(req(), { createWorker: () => w, watchdog: FAST });
    let settled = false;
    void handle.result.then(() => { settled = true; });
    handle.cancel();
    await sleep(400);
    expect(w.dead).toBe(true);
    expect(settled).toBe(false);
  });

  it('reports a syntax error from the worker', async () => {
    const report = await startRun(req('submit', 'export function ('), { createWorker: () => fakeWorker(), watchdog: FAST }).result;
    expect(report).toMatchObject({ verdict: 'compile', loadError: { kind: 'syntax' }, passed: 0, total: 3 });
  });

  it('has sane production limits', () => {
    expect(WATCHDOG).toEqual({ bootMs: 10_000, loadMs: 2_000, caseMs: 2_000, perfFactor: 4, totalMs: 20_000 });
  });
});

describe('buildReport', () => {
  it('maps a timeout while loading to tle and a runtime error to runtime', () => {
    const base = { mode: 'run' as const, planned: [], entries: [], ms: 1, at: 'x' };
    expect(buildReport({ ...base, loadError: { kind: 'timeout', message: '', line: null } }).verdict).toBe('tle');
    expect(buildReport({ ...base, loadError: { kind: 'runtime', message: '', line: null } }).verdict).toBe('runtime');
  });
});
