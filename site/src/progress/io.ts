// Export, import and migrations of progress (FR-013, NFR-006).
// The export format is a public contract: change it only through a migration (ADR-004).
import { todayISO } from '../domain/calendar';
import { CURRENT_VERSION, NOTE_MAX, isProgressV1, type ProgressV1 } from './schema';

export interface ExportFile { app: 'gprep'; version: number; exportedAt: string; progress: ProgressV1 }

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

export function exportProgress(p: ProgressV1, now: Date = new Date()): { filename: string; json: string } {
  const file: ExportFile = { app: 'gprep', version: CURRENT_VERSION, exportedAt: now.toISOString(), progress: p };
  return { filename: `gprep-progress-${todayISO(now)}.json`, json: JSON.stringify(file, null, 2) };
}

export type ImportResult =
  | { ok: true; progress: ProgressV1; dropped: string[]; problems: number; updatedAt: string }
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
  return {
    ok: true,
    progress: { ...progress, problems },
    dropped,
    problems: Object.keys(problems).length,
    updatedAt: progress.updatedAt,
  };
}
