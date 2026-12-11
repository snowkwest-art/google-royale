import type { TestsFile } from '../../../../content/types';
import type { CustomCase } from '../../../../domain/customCases';
import { execute } from './execute';
import type { CaseEntry, RunMode, WorkerMessage } from './protocol';

/** Node has no blob: imports; a data: URL does the same job for a test. */
export const importFromData = (source: string) =>
  import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`) as Promise<Record<string, unknown>>;

export async function run(code: string, tests: TestsFile, mode: RunMode, custom: CustomCase[] = [], reference?: string) {
  const messages: WorkerMessage[] = [];
  await execute({ code, tests, mode, custom, reference }, { importModule: importFromData, post: (m) => messages.push(m) });
  return {
    messages,
    entries: messages.filter((m): m is Extract<WorkerMessage, { type: 'case' }> => m.type === 'case').map((m) => m.entry as CaseEntry),
    loadError: messages.find((m): m is Extract<WorkerMessage, { type: 'load-error' }> => m.type === 'load-error') ?? null,
  };
}
