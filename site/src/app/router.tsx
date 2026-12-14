import type { ComponentType } from 'react';
import { createHashRouter, type RouteObject } from 'react-router';
import { NotFound } from '../ui/Nav';
import { Layout, PageSkeleton } from './Layout';
import { RouteError } from './RouteError';

/**
 * Each page is its own chunk; the page module default-exports the component.
 * A module without one (a stale dev-server transform, a wrong export) throws, so RouteError shows instead of a blank page.
 */
export const page = (load: () => Promise<{ default?: ComponentType }>) => async () => {
  const { default: Component } = await load();
  if (!Component) throw new Error('Модуль страницы загрузился без компонента (нет default export)');
  return { Component };
};

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />, // Layout itself failed
    children: [
      {
        errorElement: <RouteError />, // a page failed: keep the sidebar
        HydrateFallback: PageSkeleton, // first load: the sidebar renders at once, the page chunk fills in
        children: [
          { index: true, lazy: page(() => import('../features/today/TodayPage')) },
          { path: 'roadmap', lazy: page(() => import('../features/roadmap/RoadmapPage')) },
          { path: 'weeks/:weekId', lazy: page(() => import('../features/week/WeekPage')) },
          { path: 'problems', lazy: page(() => import('../features/problems/ProblemsPage')) },
          { path: 'problems/:id', lazy: page(() => import('../features/problem/ProblemPage')) },
          { path: 'problems/:id/solve', handle: { layout: 'full' }, lazy: page(() => import('../features/problem/solve/SolvePage')) },
          { path: 'patterns', lazy: page(() => import('../features/patterns/PatternsPage')) },
          { path: 'patterns/:id', lazy: page(() => import('../features/patterns/PatternPage')) },
          { path: 'sd', lazy: page(() => import('../features/system-design/SdPage')) },
          { path: 'sd/topics', lazy: page(() => import('../features/system-design/SdTopicsPage')) },
          { path: 'sd/topics/:id', lazy: page(() => import('../features/system-design/SdTopicPage')) },
          { path: 'sd/:id', lazy: page(() => import('../features/system-design/SdCardPage')) },
          { path: 'base', lazy: page(() => import('../features/base/BasePage')) },
          { path: 'base/:id', lazy: page(() => import('../features/base/BaseTopicPage')) },
          { path: 'checkpoints/:id', lazy: page(() => import('../features/checkpoints/CheckpointPage')) },
          { path: 'settings', lazy: page(() => import('../features/settings/SettingsPage')) },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];

export const createAppRouter = () => createHashRouter(routes);
