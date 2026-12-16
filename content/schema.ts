// Content contract for content/. Types only — import them in the site:
//   import type { Roadmap, ProblemFrontmatter, TestsFile } from '../content/schema';
// Progress, attempts and the daily queue come later in progress-model.md.

// ---------- primitives ----------

/** 'YYYY-MM-DD', calendar of Europe/Warsaw. */
export type ISODate = string;
export type WeekId =
  | 'W0' | 'W1' | 'W2' | 'W3' | 'W4' | 'W5' | 'W6' | 'W7' | 'W8'
  | 'W9' | 'W10' | 'W11' | 'W12' | 'W13' | 'W14' | 'W15' | 'W16';
export type Phase = 1 | 2 | 3 | 4;
/** Plan problems: 'w01-02' (week 01, 2nd problem of the week). Pool: 'pool-07'. */
export type ProblemId = string;
export type Difficulty = 'easy' | 'medium' | 'hard';
/** solo — alone, code runs; group — brainstorm on the call (status capped at 'hint');
 *  timed — interview mode: 45 min, Google Doc, no running code. */
export type Format = 'solo' | 'group' | 'timed';

/** Nodes of the pattern map. 'foundation' nodes have no conspectus of their own. */
export type PatternId =
  | 'big-o' | 'matrix'                                   // foundation
  | 'hash-map' | 'two-pointers' | 'prefix-sum'
  | 'stack' | 'linked-list' | 'recursion' | 'binary-search'
  | 'sliding-window' | 'intervals' | 'tree' | 'heap'
  | 'graph' | 'backtracking' | 'trie' | 'dp';

// ---------- problem.md frontmatter ----------

export interface ProblemSource {
  site: 'LeetCode' | 'BFE' | 'learnersbucket' | 'Original'; // Original: our own drill
  title: string;          // original title, for searching and submitting there
  url: string | null;     // null only for Original
  difficulty: Difficulty; // as on the source site
}

interface ProblemFrontmatterBase {
  id: ProblemId;
  title: string;          // our own title
  source: ProblemSource;
  week: WeekId | null;    // null for pool problems
  date: ISODate | null;   // day of the first attempt; null for pool
  phase: Phase | null;
  format: Format;
  patterns: PatternId[];  // first one is the primary pattern
  prerequisites: PatternId[];
  timer_minutes: number;  // first attempt: W0 30, solo 40, group 25, timed 45
  signature: string;      // TypeScript-style, shown to the user
  verified: boolean;      // reference solution passed all tests in Node
  pool_level?: 1 | 2 | 3; // pool problems only
}

export type ProblemFrontmatter = ProblemFrontmatterBase &
  ({ function: string; class?: never } | { class: string; function?: never });

/** problem.md sections, in this exact order (## headings). */
export const PROBLEM_SECTIONS = [
  'Statement', 'Examples', 'Constraints', 'Hints', 'Solution',
  'Why it works', 'Complexity', 'Common mistakes', 'Follow-ups', 'Re-solve checklist',
] as const;

// ---------- ladder: optional steps inside a pattern (content/ladder/<id>-<slug>/) ----------

/** 0 — разогрев (super easy, often our own drill), 1 — лёгкие, 2 — вход в medium. */
export type LadderLevel = 0 | 1 | 2;
/** 'big-o-l0-1': pattern, level, order within the level. */
export type LadderId = string;

interface LadderFrontmatterBase {
  id: LadderId;
  title: string;
  source: ProblemSource;
  pattern: PatternId;
  level: LadderLevel;
  order: number;
  optional: true;          // never required, never counted in the 62, no checkpoint impact
  timer_minutes: number;   // suggestion: L0 10, L1 20, L2 35
  signature: string;
  verified: boolean;
}

export type LadderFrontmatter = LadderFrontmatterBase &
  ({ function: string; class?: never } | { class: string; function?: never });

/** Ladder cards are lighter: no follow-ups and no re-solve checklist (ladders are not re-solved). */
export const LADDER_SECTIONS = [
  'Statement', 'Examples', 'Constraints', 'Hints', 'Solution',
  'Why it works', 'Complexity', 'Common mistakes',
] as const;

// ---------- tests.json (optional) ----------
// Decision of 2026-12-09: the site only displays cards; code runs in the user's own IDE.
// Cards ship problem.md; the 17 plan cards and the ladder cards whose definitions tools/build-ladder.mjs can
// turn into tests (TASK-008) also carry starter.js, solution.js and tests.json; the types below describe those files.

export type CompareMode =
  | 'exact'           // deep equality
  | 'unordered'       // top-level array order is irrelevant
  | 'unordered-deep'  // order irrelevant at every nesting level (subsets, groups)
  | 'float'           // numbers within 1e-5 relative tolerance
  | 'pattern';        // expected is an array of results; {oneOf: [...], distinct?: n} accepts any listed value
                      // (distinct: at least n different values over all oneOf positions together). For random methods.

/** How a JSON argument becomes a structure before the call. */
export type IoArgType =
  | 'json' | 'list' | 'tree' | 'graph'
  | 'cycleList'            // [values, pos]: tail links back to node #pos, -1 = no cycle
  | 'countedArray'         // array behind a Proxy; with limits.reads, more index reads throw
  | 'atLeastPredicate'     // number t -> function x => x >= t; with limits.calls, more calls throw
  | 'guessApi'             // secret number -> guess(x) returning -1 / 0 / 1; with limits.calls, more calls throw
  | 'hidden'               // a list (values) that is not passed to the function; only feeds `withTail` / `sharedNode`
  | { treeNode: number }   // value -> reference to the node with that val in arg #treeNode
  | { withTail: number };  // values -> list whose last node links to the (decoded) list in arg #withTail

/** How the returned value is turned back into JSON for comparison. */
export type IoResultType =
  | 'json' | 'list' | 'tree' | 'graph'
  | 'nodeVal'                 // a returned node is compared by .val
  | { mutatedArg: number }    // in-place problems: compare arg #k after the call
  | { countWithPrefixOf: number } // returns k and the first k elements of arg #k are the answer: [k, arg.slice(0, k)]
  | { sharedNode: number }    // a returned node must be the head of the list in (hidden) arg #k: its val, else a marker string; null stays null; 'the input lists were changed' if any node of a list argument got another val/next
  | { sameNodes: number };    // list result made of exactly the node objects of list #k (identity): 'values were changed' if a val was rewritten, 'new nodes were created' / 'nodes were lost' otherwise

/** Any value inside args/expected may be a generator (see tools/testgen.js). */
export type GeneratorName = 'range' | 'repeat' | 'cycle' | 'randomInts' | 'randomString' | 'shuffle' | 'reverse' | 'concat';
export interface Generator { $gen: GeneratorName; [param: string]: unknown }

interface CaseBase {
  name: string;
  example?: boolean;     // shown in the statement; "Run" executes only these
  perf?: boolean;        // max-constraint case; must reject the brute force
  timeLimitMs?: number;  // required when perf is true; ~25x the reference time in Node, min 250
  compare?: CompareMode; // overrides the file-level mode
  /** Deterministic complexity checks: O(log n) problems fail a linear scan by count, not by time. */
  limits?: { reads?: number; calls?: number };
}

export interface FunctionCase extends CaseBase {
  args: unknown[];
  expected?: unknown;
  expectedAnyOf?: unknown[]; // several correct answers
}

export interface FunctionTests {
  function: string;
  compare: CompareMode;
  /** Set when the brute force from the card has the same time complexity (it only uses more
   *  memory or an extra log factor), so the perf case cannot reject it. Text says why. */
  bruteMayPass?: string;
  io?: { args?: IoArgType[]; result?: IoResultType }; // default: everything 'json'
  cases: FunctionCase[];
}

/** Design-a-class problems (LRU Cache, Time Based Key-Value Store, Trie, ...).
 *  ops[0] is the constructor; its expected value is null. */
export interface ClassCase extends CaseBase {
  ops: string[];
  args: unknown[][];
  expected: unknown[];
}

export interface ClassTests {
  class: string;
  compare: CompareMode;
  bruteMayPass?: string;
  cases: ClassCase[];
}

export type TestsFile = FunctionTests | ClassTests;

// ---------- theory/<pattern-id>.md frontmatter ----------

export interface TheoryFrontmatter {
  id: PatternId;
  title: string;
  week: WeekId;
  prerequisites: PatternId[];
  anchor_problems: ProblemId[];
  unlocks: PatternId[];
}

// ---------- base/<id>.md frontmatter: fundamentals outside the plan (networking, testing, …) ----------

export interface BaseFrontmatter {
  id: string;      // kebab-case, equals the file name
  title: string;
  summary: string; // one or two sentences for the section list
  order: number;   // position in the list, unique
}

// ---------- roadmap.json ----------

export type ResourceKind =
  | 'video' | 'tih' | 'top' | 'bctci' | 'bfe' | 'learnersbucket'
  | 'leetcode' | 'article' | 'drill';

export interface Resource {
  kind: ResourceKind;
  title: string;
  url: string | null;
  timecode?: string;   // video chapters
  number?: number;     // BFE problem number as on the site
  minutes?: number;    // estimate, where the plan or audit gives one
  note?: string;
  audit?: number;      // row of the approved audit table that introduced or changed it
}

export interface PlannedProblem {
  id: ProblemId;
  date: ISODate;
  order: number;           // order within the day: 1 first
  format: Format;
  timer_minutes: number;
  source: ProblemSource;
  patterns: PatternId[];
  grind75: boolean;
  note?: string;           // e.g. "solve before the group call"
  audit?: number;
}

export interface Week {
  id: WeekId;
  phase: Phase;
  start: ISODate;
  end: ISODate;
  workdays: ISODate[];
  mode: 'new' | 'resolve-only';
  topic: string;
  theory: Resource[];
  implement: Resource[];   // "Реализация с нуля"
  warmups: Resource[];     // not counted as plan problems, no cards
  js_notes: string[];      // "Важно для JS"
  group: string;
  problems: PlannedProblem[];
  resolve_hint: ProblemId[]; // plan's "Повтор по графику" — informational, engine computes due dates
  day_rules?: Record<'mon' | 'tue' | 'wed' | 'thu' | 'fri', string>; // W15–W16
  checkpoint?: CheckpointId;
}

export interface PatternNode {
  id: PatternId;
  title: string;
  kind: 'foundation' | 'pattern';
  week: WeekId;
  prerequisites: PatternId[];
  theory: string | null;   // path under content/, e.g. 'theory/hash-map.md'
}

export type CheckpointId = 'start' | 'KT1' | 'KT2' | 'KT3' | 'pre-onsite';

/** Metric names are computed from attempts/mocks; exact formulas live in progress-model.md. */
export type MetricId =
  | 'diagnosticDone' | 'problemsAttempted' | 'unsolvedShare' | 'complexityStatedAll'
  | 'patternFamiliesAttempted' | 'recognitionHits' | 'mocksAtLeast'
  | 'mocksConsecutiveAtLeast' | 'timedCleanInLast' | 'bossClean';

export interface Criterion {
  id: string;
  text: string;            // as worded in the plan
  source: 'auto' | 'manual';
  metric?: MetricId;
  op?: '>=' | '<=';
  value?: number;          // pass threshold
  target?: number;         // plan's goal, shown next to the threshold
  params?: Record<string, unknown>;
}

export interface Checkpoint {
  id: CheckpointId;
  title: string;
  date: ISODate | null;
  week: WeekId | null;
  boss: string | null;     // the test itself ("уровень-босс")
  criteria: Criterion[];   // all are mandatory
  on_fail: string;
}

export interface ResolveRules {
  clean: { after_days: number[] };
  hint: { after_days: number[]; on_fail_extra_days: number };
  unsolved: { after_days: number[]; on_fail_extra_days: number };
  group_status_cap: 'hint';
  timer: { fraction_of_first: number; max_minutes: number };
  doc_only_from: WeekId;
  reschedule_to: ('thu' | 'fri')[];
}

export interface LadderEntry {
  id: LadderId;
  slug: string;            // folder suffix
  source: ProblemSource;
}

export interface PatternLadder {
  pattern: PatternId;
  levels: { level: LadderLevel; title: string; problems: LadderEntry[] }[];
}

/** Optional steps inside a pattern node: warm-up → easy → entry medium, all open at once. */
export interface LadderRules {
  optional: true;
  counts_toward_plan: false;
  resolve: 'none';         // ladder problems are not scheduled for re-solving
  skip_allowed: true;      // any problem can be skipped; a skipped one stays "not started"
  levels: { level: LadderLevel; title: string; opens: string }[]; // opens: "сразу", every level is open at once
}

export interface PoolProblem {
  id: ProblemId;
  source: ProblemSource;
  patterns: PatternId[];
  grind75: true;
  audit?: number;
}

export interface Roadmap {
  version: string;
  timezone: 'Europe/Warsaw';
  holidays: ISODate[];
  phases: { id: Phase; title: string; weeks: WeekId[] }[];
  patterns: PatternNode[];
  weeks: Week[];
  checkpoints: Checkpoint[];
  resolve_rules: ResolveRules;
  pool: { levels: { level: 1 | 2 | 3; title: string; when: string; problems: PoolProblem[] }[] };
  ladder_rules: LadderRules;
  ladders: PatternLadder[];
  audit: { row: number; title: string }[];
}

// ---------- system-design/ (TASK-006): a separate scope, outside the algorithm plan ----------

/** w00-d1 … w14-d2 (mandatory, by plan week) or ex-01 … (extra, outside the weeks). */
export type SdId = string;
/** A mandatory card lives in a plan week; every extra card lives in the «Дополнительно» pool. */
export type SdWeekRef = WeekId | 'extra';
export type SdTier = 'mandatory' | 'extra';
/** L0 component (30 min), L1 frontend app, L2 system / backend (45 min). */
export type SdLevel = 'L0' | 'L1' | 'L2';
/** How sure we are that Google asks this topic: A sure … D no link found. */
export type SdEvidence = 'A' | 'B' | 'C' | 'D';
export type SdTopicId = `sd-${string}`;

/** system-design/cards/<id>-<slug>/design.md frontmatter. */
export interface SdFrontmatter {
  id: SdId;
  slug: string;
  title: string;
  week: SdWeekRef;
  tier: SdTier;
  level: SdLevel;
  timer: 30 | 45;
  evidence: SdEvidence;
  evidence_note: string;
  theory: SdTopicId[];
  related?: { algorithms?: string[]; js?: string[] };
  sources: { title: string; url: string | null; used: string }[]; // url null = not a web page (e.g. our own plan)
}

/** Body skeleton of a design card: H2 halves, each with its H3 subsections in this order. */
export const SD_SECTIONS = {
  'Задача': ['Prompt', 'Requirements given', 'Out of scope', 'Как это может звучать в Google', 'Как тренироваться'],
  'Решение': [
    'Ход ответа по минутам', 'Вопросы интервьюеру', 'Требования и оценки', 'Архитектура', 'Модель данных',
    'Интерфейсы', 'Глубина', 'Если интервьюер уходит в бэкенд', 'Эксплуатация', 'Где попросят написать код',
    'Follow-up вопросы', 'Частые ошибки', 'Уровни ответа', 'Чек-лист самопроверки', 'Источники',
  ],
} as const;

export interface SdTopic { id: SdTopicId; title: string }
export interface SdExtraGroup { title: string; ids: SdId[] }
/** A week of the SD plan: same id and dates as the roadmap week. Every week has mandatory cards; W0–W5 also theory topics. */
export interface SdWeek { id: WeekId; focus: string; topics: SdTopicId[]; note?: string }

/** system-design/plan.json. */
export interface SdPlan {
  version: 1;
  weeks: SdWeek[];   // exactly W0…W14, in order
  topics: SdTopic[]; // every topic a card may reference
  /** Extra cards: not in the weeks, grouped by theme. Every ex-NN card sits in exactly one group. */
  extra: { title: string; note: string; groups: SdExtraGroup[] };
}

// ---------- system-design/theory/<sd-id>.md: a topic conspectus (TASK-007) ----------

/** The H2 skeleton of a conspectus, in order. The third slot is «Варианты и компромиссы», or «Шаги» for a process topic. */
export const SD_TOPIC_SECTIONS = [
  'Зачем на интервью', 'Ключевые идеи', ['Варианты и компромиссы', 'Шаги'], 'Ответ уровня L5',
  'Частые ошибки', 'Проверь себя', 'Источники',
] as const;

export type SdTopicStatus = 'draft' | 'ready';

/** Title and week live in plan.json only. */
export interface SdTopicFrontmatter {
  id: SdTopicId;          // equals the file name and a topic of plan.json
  status: SdTopicStatus;  // draft: shown with the «черновик» tag until the owner has read it
  checked: ISODate;       // when the changeable facts were last checked
}
