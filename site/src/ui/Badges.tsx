import { Link } from 'react-router';
import type { Difficulty, Format, ProblemSource } from '../content/types';
import type { Status } from '../domain/types';
import { FORMAT_LABEL, STATUS_LABEL } from './labels';

export function StatusDot({ status }: { status: Status }) {
  return <span className={`dot dot--${status}`} role="img" aria-label={STATUS_LABEL[status]} title={STATUS_LABEL[status]} />;
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>;
}

export function FormatBadge({ format }: { format: Format }) {
  return <span className={`badge badge--format-${format}`}>{FORMAT_LABEL[format]}</span>;
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`badge badge--${difficulty}`}>{difficulty}</span>;
}

export function PatternChip({ id, title }: { id: string; title: string }) {
  return <Link className="chip" to={`/patterns/${id}`}>{title}</Link>;
}

/** "Title · Site" linking to the original; our own drills (site Original) have no page to link to. */
export function SourceLink({ source }: { source: ProblemSource }) {
  if (source.url === null) return <span>{source.title} · своя задача</span>;
  return <ExternalLink href={source.url}>{source.title} · {source.site}</ExternalLink>;
}

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}
