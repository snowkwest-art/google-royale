// Static content compiled at build time, plus lookups. Imported by features and app.
import index from 'virtual:content-index';
import { buildExtrasSchedule } from '../domain/extras';
import type { Checkpoint, LadderLevel, PatternNode, ProblemIndexItem, Week } from './types';

export const roadmap = index.roadmap;
export const problems: ProblemIndexItem[] = index.problems;
export const planProblems = problems.filter((p) => p.kind === 'plan');
/** Optional ladder steps: outside the plan, checkpoints and re-solving. */
export const ladderProblems = problems.filter((p) => p.kind === 'ladder');
/** TASK-003: a suggested day for each ladder step, built once; the calendar shows them as "доп.". */
export const extrasSchedule = buildExtrasSchedule(roadmap, planProblems, ladderProblems);

export const problemById = new Map(problems.map((p) => [p.id, p]));
export const weekById = new Map<string, Week>(roadmap.weeks.map((w) => [w.id, w]));
export const patternById = new Map<string, PatternNode>(roadmap.patterns.map((p) => [p.id, p]));
export const checkpointById = new Map<string, Checkpoint>(roadmap.checkpoints.map((c) => [c.id, c]));

const theoryIds = new Set<string>(index.theoryIds);
export const hasTheory = (patternId: string) => theoryIds.has(patternId);

export const patternTitle = (id: string) => patternById.get(id)?.title ?? id;
export const ladderLevelTitle = (level: LadderLevel) =>
  roadmap.ladder_rules.levels.find((l) => l.level === level)?.title ?? `Уровень ${level}`;
export const phaseTitle = (phase: number) => roadmap.phases.find((p) => p.id === phase)?.title ?? `Фаза ${phase}`;
