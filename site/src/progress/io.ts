// Export, import and migrations of progress (FR-013, NFR-006).
// The export format is a public contract: change it only through a migration (ADR-004).
import { todayISO } from '../domain/calendar';
import { isCodeV1, isEmptyRecord, persistable, type CodeV1 } from './codeSchema';
import { CURRENT_VERSION, NOTE_MAX, isProgressV1, type ProgressV1 } from './schema';

export interface ExportFile {
  app: 'gprep'; version: number; exportedAt: string; progress: ProgressV1;
  /** Optional (TASK-005, D5): the user's code and own cases only. The starter code never goes in. */
  code?: CodeV1;
}

/** vN -> vN+1. Empty while there is only version 1; add entries when ProgressV2 appears. */
const MIGRATIONS: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

/** Bring stored or imported data to the current version. null = unusable (garbage, or from a newer app). */
export function migrate(raw: unknown): ProgressV1 | null {
  if (typeof raw !== 'object' || raw === null) return null;
  let data = raw as Record<string, unknown>;
  let version = data.version;
  if (typeof version !== 'number' || version > CURRENT_VERSION) return null;
  while (version < CURRENT_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) return null;
    data = step(data);
    version = data.version;
    if (typeof version !== 'number') return null;
  }
  return isProgressV1(data) ? data : null;
}

const withoutEmpty = (code: CodeV1): CodeV1 =>
  ({ ...code, problems: Object.fromEntries(Object.entries(code.problems).filter(([, r]) => !isEmptyRecord(r))) });

export function exportProgress(p: ProgressV1, now: Date = new Date(), code: CodeV1 | null = null): { filename: string; json: string } {
  const file: ExportFile = { app: 'gprep', version: CURRENT_VERSION, exportedAt: now.toISOString(), progress: p };
  const kept = code ? withoutEmpty(persistable(code)) : null;
  if (kept && Object.keys(kept.problems).length > 0) file.code = kept;
  return { filename: `gprep-progress-${todayISO(now)}.json`, json: JSON.stringify(file, null, 2) };
}

export type ImportResult =
  | {
      ok: true; progress: ProgressV1; dropped: string[]; problems: number; updatedAt: string;
      /** Present only when the file has a `code` field that passed the guard and has known problems. */
      code?: CodeV1; codeProblems?: number; codeDropped?: string[];
      /** The file has a `code` field that failed the guard: skipped, progress is still imported. */
      codeInvalid?: true;
    }
  | { ok: false; error: string };

/** Parse an export file. Never throws: the caller shows `error` and keeps the current data. */
export function parseImport(text: string, knownIds: Set<string>): ImportResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Это не JSON-файл.' };
  }
  if (typeof file !== 'object' || file === null || (file as { app?: unknown }).app !== 'gprep') {
    return { ok: false, error: 'Это не файл прогресса gprep.' };
  }
  const { version, progress: raw } = file as { version?: unknown; progress?: unknown };
  if (typeof version === 'number' && version > CURRENT_VERSION) {
    return { ok: false, error: `Файл из более новой версии сайта (v${version}). Обновите страницу.` };
  }
  const progress = migrate(raw);
  if (!progress) return { ok: false, error: 'Файл повреждён: данные не прошли проверку.' };

  const dropped = Object.keys(progress.problems).filter((id) => !knownIds.has(id));
  const problems = Object.fromEntries(
    Object.entries(progress.problems)
      .filter(([id]) => knownIds.has(id))
      .map(([id, pp]) => [id, pp.note && pp.note.length > NOTE_MAX ? { ...pp, note: pp.note.slice(0, NOTE_MAX) } : pp]),
  );
  const result = {
    ok: true as const,
    progress: { ...progress, problems },
    dropped,
    problems: Object.keys(problems).length,
    updatedAt: progress.updatedAt,
  };
  const rawCode = (file as { code?: unknown }).code;
  if (rawCode === undefined) return result;
  if (!isCodeV1(rawCode)) return { ...result, codeInvalid: true };
  const kept = Object.entries(rawCode.problems).filter(([id, r]) => knownIds.has(id) && !isEmptyRecord(r));
  const codeDropped = Object.keys(rawCode.problems).filter((id) => !knownIds.has(id));
  if (kept.length === 0) return { ...result, codeProblems: 0, codeDropped };
  return { ...result, code: { ...rawCode, problems: Object.fromEntries(kept) }, codeProblems: kept.length, codeDropped };
}
