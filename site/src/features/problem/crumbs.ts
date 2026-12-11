// Shared by the reading page and the solve page: the breadcrumbs and the prev/next targets.
import { patternTitle, phaseTitle } from '../../content';
import type { ProblemIndexItem } from '../../content/types';
import type { Crumb, NavTarget } from '../../ui/Nav';

export function crumbsFor(item: ProblemIndexItem): Crumb[] {
  if (item.kind === 'ladder') {
    const pattern = item.patterns[0];
    return [
      { label: 'Паттерны', to: '/patterns' },
      { label: patternTitle(pattern), to: `/patterns/${pattern}` },
      { label: item.id, mono: true },
    ];
  }
  if (item.kind === 'pool') {
    return [{ label: 'Задачи', to: '/problems' }, { label: `Пул ${item.poolLevel}`, to: `/problems?scope=pool-${item.poolLevel}` }, { label: item.id, mono: true }];
  }
  return [
    { label: `Фаза ${item.phase} · ${phaseTitle(item.phase ?? 0)}`, to: '/roadmap' },
    { label: item.week ?? '', to: `/weeks/${item.week}` },
    { label: item.id, mono: true },
  ];
}

/**
 * A neighbour in the prev/next bar. From the solve page a neighbour with tests opens in its solve mode,
 * one without tests on its reading page.
 */
export const target = (p: ProblemIndexItem | null, hotkey: string, from: ProblemIndexItem, fromSolve = false): NavTarget | null =>
  p && {
    to: fromSolve && p.hasTests ? `/problems/${p.id}/solve` : `/problems/${p.id}`,
    id: p.id,
    title: p.title ?? p.source.title,
    hotkey,
    crossing: p.week && from.week && p.week !== from.week ? p.week : undefined,
  };
