import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Difficulty, Format, ProblemSource } from '../content/types';
import type { StatusCounts } from '../domain/metrics';
import type { Status } from '../domain/types';
import { Icon } from './Icon';
import { FORMAT_LABEL, STATUS_LABEL } from './labels';

/**
 * Status mark: shape and colour (WCAG 1.4.1). Ring = not started, half = with a hint,
 * filled circle with a tick = clean, square = unsolved. `decorative` hides it when a label already says it.
 */
export function StatusDot({ status, decorative = false, labels = STATUS_LABEL }: {
  status: Status; decorative?: boolean; labels?: Record<Status, string>; // system design has its own words
}) {
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': labels[status], title: labels[status] };
  return (
    <span className={`sm sm--${status}`} {...a11y}>
      {status === 'clean' && (
        <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 6.2l2.2 2.2 4.8-4.8" /></svg>
      )}
    </span>
  );
}

export function StatusBadge({ status, labels = STATUS_LABEL }: { status: Status; labels?: Record<Status, string> }) {
  return <span className={`badge badge--${status}`}>{labels[status]}</span>;
}

const FORMAT_ICON: Partial<Record<Format, 'group' | 'timer'>> = { group: 'group', timed: 'timer' };

export function FormatBadge({ format }: { format: Format }) {
  const icon = FORMAT_ICON[format];
  return (
    <span className={`tag tag--format-${format}`}>
      {icon && <Icon name={icon} />}
      {FORMAT_LABEL[format]}
    </span>
  );
}

/** One to three bars plus the word; no status colours (they mean outcomes, not difficulty). */
export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className={`diff diff--${difficulty}`}>
      <span className="diff__bars" aria-hidden="true"><i /><i /><i /></span>
      {difficulty}
    </span>
  );
}

export function PatternChip({ id, title }: { id: string; title: string }) {
  return <Link className="chip chip--pattern" to={`/patterns/${id}`}>{title}</Link>;
}

/** "Title · Site" linking to the original; our own drills (site Original) have no page to link to. */
export function SourceLink({ source }: { source: ProblemSource }) {
  if (source.url === null) return <span>{source.title} · своя задача</span>;
  return <ExternalLink href={source.url}>{source.title} · {source.site}</ExternalLink>;
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

/** A key hint. Hidden from assistive tech: the control carries aria-keyshortcuts instead. */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd aria-hidden="true">{children}</kbd>;
}

/** One bar split by outcome: clean, with a hint (hatched), unsolved; the rest of the track is "not started". */
export function StatusMeter({ counts, label, legend = false }: { counts: StatusCounts; label: string; legend?: boolean }) {
  const pct = (n: number) => (counts.total ? `${(n / counts.total) * 100}%` : '0%');
  const text = `${label}: ${counts.clean} чисто, ${counts.hint} с подсказкой, ${counts.unsolved} не решил из ${counts.total}`;
  return (
    <>
      <div className="meter" role="img" aria-label={text}>
        <span className="meter__clean" style={{ width: pct(counts.clean) }} />
        <span className="meter__hint" style={{ width: pct(counts.hint) }} />
        <span className="meter__unsolved" style={{ width: pct(counts.unsolved) }} />
      </div>
      {legend && (
        <p className="meter__legend" aria-hidden="true">
          <span><StatusDot status="clean" decorative />{counts.clean} чисто</span>
          <span><StatusDot status="hint" decorative />{counts.hint} с подсказкой</span>
          <span><StatusDot status="unsolved" decorative />{counts.unsolved} не решил</span>
        </p>
      )}
    </>
  );
}
