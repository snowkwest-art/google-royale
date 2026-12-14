// Shapes produced by site/build/content-plugin.ts and consumed by the app.
// Types only: build/ imports them from here; the app never imports build/ (architecture §3).
import type {
  Roadmap, ProblemFrontmatter, LadderFrontmatter, LadderLevel, TheoryFrontmatter, ProblemSource,
  WeekId, Phase, Format, PatternId, ProblemId, ISODate,
  SdFrontmatter, SdId, SdWeekRef, SdTier, SdLevel, SdEvidence, SdTopicId, SdPlan, BaseFrontmatter,
  SdTopicFrontmatter, SdTopicStatus,
} from '../../../content/schema';

export type {
  Roadmap, Week, PatternNode, Checkpoint, CheckpointId, Criterion, Resource,
  ProblemFrontmatter, LadderFrontmatter, LadderLevel, PatternLadder, TheoryFrontmatter, ProblemSource,
  WeekId, Phase, Format, PatternId, ProblemId, ISODate, Difficulty, TestsFile, CompareMode, BaseFrontmatter,
  SdTopicFrontmatter, SdTopicStatus,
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

// ---------- system design (TASK-006): own index and chunks, never part of `problems` ----------

export type {
  SdId, SdWeekRef, SdTier, SdLevel, SdEvidence, SdTopicId, SdFrontmatter, SdTopic, SdWeek, SdPlan, SdExtraGroup,
} from '../../../content/schema';

export interface SdIndexItem {
  id: SdId;
  title: string;
  week: SdWeekRef;
  tier: SdTier;
  level: SdLevel;
  timer: number;
  evidence: SdEvidence;
  evidenceNote: string;
  theory: SdTopicId[];
  algorithms: string[];
  js: string[];
  order: number; // position in the SD plan: week, then mandatory before extra, then number
}

export interface SdSection { html: string; toc: Heading[] }

export interface SdCard {
  frontmatter: SdFrontmatter;
  task: SdSection;
  solution: SdSection;
  diagrams: number; // mermaid blocks rendered to SVG at build time (ADR-013)
  links: string[];
}

/** Status and check date of a topic that has a conspectus (TASK-007). */
export interface SdTopicMeta { status: SdTopicStatus; checked: ISODate }

export interface SdIndex {
  plan: SdPlan;
  items: SdIndexItem[];
  /** Only the topics with a theory/<id>.md; a topic of the plan without one shows a stub page. */
  topicDocs: Partial<Record<SdTopicId, SdTopicMeta>>;
}

/** A compiled conspectus (system-design/theory/<id>.md?sdtopic). */
export interface SdTopicDoc {
  frontmatter: SdTopicFrontmatter;
  html: string;
  toc: Heading[];
  links: string[];
  diagrams: number;
}

// ---------- base: fundamentals outside the plan (networking, testing, …), own index and chunks ----------

export type BaseIndexItem = Pick<BaseFrontmatter, 'id' | 'title' | 'summary'>;

export interface BaseDoc {
  frontmatter: BaseFrontmatter;
  html: string;
  toc: Heading[];
  links: string[];
}
