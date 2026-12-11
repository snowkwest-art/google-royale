// Test helpers shared by domain, progress and feature tests.
import type { ProblemIndexItem } from '../content/types';

export function item(partial: Partial<ProblemIndexItem> & { id: string }): ProblemIndexItem {
  return {
    kind: 'plan', title: null,
    source: { site: 'LeetCode', title: `LC ${partial.id}`, url: `https://leetcode.com/problems/${partial.id}/`, difficulty: 'easy' },
    week: 'W1', phase: 1, date: '2027-01-04', order: 1, format: 'solo', timer_minutes: 40,
    patterns: ['hash-map'], grind75: true, poolLevel: null, level: null, hasCard: false, hasTests: false,
    ...partial,
  };
}
