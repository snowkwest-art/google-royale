// The worker: no DOM, no localStorage, no cookies. All the logic is in execute.ts; this file only wires messages.
import { execute } from './execute';
import type { RunRequest, WorkerMessage } from './protocol';

const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<RunRequest>) => void) | null;
  postMessage(message: WorkerMessage): void;
};

/** The user's code arrives as text and becomes a module through a blob: URL (no eval, no new Function). */
async function importFromBlob(source: string): Promise<Record<string, unknown>> {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try {
    return await import(/* @vite-ignore */ url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

ctx.onmessage = (e) => {
  void execute(e.data, { importModule: importFromBlob, post: (m) => ctx.postMessage(m) }).catch((err) => {
    ctx.postMessage({ type: 'load-error', kind: 'runtime', message: String(err), line: null });
  });
};
