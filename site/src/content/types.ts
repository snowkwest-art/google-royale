// Shapes produced by site/build/content-plugin.ts and consumed by the app.
// Types only: build/ imports them from here; the app never imports build/ (architecture §3).
import type {
  Roadmap, ProblemFrontmatter, LadderFrontmatter, LadderLevel, TheoryFrontmatter, ProblemSource,
  WeekId, Phase, Format, PatternId, ProblemId, ISODate,
} from '../../../content/schema';

export type {
  Roadmap, Week, PatternNode, Checkpoint, CheckpointId, Criterion, Resource,
  ProblemFrontmatter, LadderFrontmatter, LadderLevel, PatternLadder, TheoryFrontmatter, ProblemSource,
  WeekId, Phase, Format, PatternId, ProblemId, ISODate, Difficulty, TestsFile, CompareMode,
} from '../../../content/schema';

/** A plan or pool card, or an optional ladder step (content/ladder/). */
export type CardFrontmatter = ProblemFrontmatter | LadderFrontmatter;
export type CardKind = 'plan' | 'ladder';

export interface Heading { id: string; title: string; level: 2 | 3 }

export type CardHtmlKey =
  | 'statement' | 'examples' | 'constraints' | 'solution'
  | 'whyItWorks' | 'complexity' | 'commonMistakes';

export interface ProblemCard {
  frontmatter: CardFrontmatter;
  html: Record<CardHtmlKey, string>;
  hints: { label: string; html: string }[];       // exactly 3
  followUps: { question: string; html: string }[]; // empty for ladder steps
  checklist: string | null;                         // re-solve checklist; null for ladder steps (not re-solved)
  starter: string | null;                           // raw code, for "Copy"; null when the card ships problem.md only
  starterHtml: string | null;                       // highlighted at build time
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
  kind: 'plan' | 'pool' | 'ladder';
  title: string | null;          // our title from the card; null while there is no card
  source: ProblemSource;
  week: WeekId | null;
  phase: Phase | null;
  date: ISODate | null;
  order: number | null;          // order of the day (plan) or within the ladder level
  format: Format | null;         // null for pool problems
  timer_minutes: number | null;
  patterns: PatternId[];
  grind75: boolean;
  poolLevel: 1 | 2 | 3 | null;
  level: LadderLevel | null;     // ladder steps only: 0 warm-up, 1 easy, 2 into medium
  hasCard: boolean;
  hasTests: boolean;             // tests.json (with starter.js and solution.js) exists: the card has a solve mode
  note?: string;
}

export type SiteRoadmap = Omit<Roadmap, 'audit'>;

export interface ContentIndex {
  roadmap: SiteRoadmap;
  problems: ProblemIndexItem[];
  theoryIds: PatternId[];
}
