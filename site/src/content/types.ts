// Shapes produced by site/build/content-plugin.ts and consumed by the app.
// Types only: build/ imports them from here; the app never imports build/ (architecture §3).
import type {
  Roadmap, ProblemFrontmatter, TheoryFrontmatter, ProblemSource,
  WeekId, Phase, Format, PatternId, ProblemId, ISODate,
} from '../../../content/schema';

export type {
  Roadmap, Week, PatternNode, Checkpoint, CheckpointId, Criterion, Resource,
  ProblemFrontmatter, TheoryFrontmatter, ProblemSource, WeekId, Phase, Format,
  PatternId, ProblemId, ISODate, Difficulty,
} from '../../../content/schema';

export interface Heading { id: string; title: string; level: 2 | 3 }

export type CardHtmlKey =
  | 'statement' | 'examples' | 'constraints' | 'solution'
  | 'whyItWorks' | 'complexity' | 'commonMistakes' | 'checklist';

export interface ProblemCard {
  frontmatter: ProblemFrontmatter;
  html: Record<CardHtmlKey, string>;
  hints: { label: string; html: string }[];       // exactly 3
  followUps: { question: string; html: string }[];
  starter: string;                                  // raw code, for "Copy"
  starterHtml: string;                              // highlighted at build time
  links: string[];                                  // internal links, checked at build time
}

export interface TheoryDoc {
  frontmatter: TheoryFrontmatter;
  html: string;
  toc: Heading[];
  links: string[];
}

export interface ProblemIndexItem {
  id: ProblemId;
  kind: 'plan' | 'pool';
  title: string | null;          // our title from the card; null while there is no card
  source: ProblemSource;
  week: WeekId | null;
  phase: Phase | null;
  date: ISODate | null;
  order: number | null;
  format: Format | null;         // null for pool problems
  timer_minutes: number | null;
  patterns: PatternId[];
  grind75: boolean;
  poolLevel: 1 | 2 | 3 | null;
  hasCard: boolean;
  note?: string;
}

export type SiteRoadmap = Omit<Roadmap, 'audit'>;

export interface ContentIndex {
  roadmap: SiteRoadmap;
  problems: ProblemIndexItem[];
  theoryIds: PatternId[];
}
