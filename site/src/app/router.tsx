import type { ComponentType } from 'react';
import { createHashRouter, type RouteObject } from 'react-router';
import { NotFound } from '../ui/Nav';
import { Layout } from './Layout';
import { RouteError } from './RouteError';

/** Each page is its own chunk; the page module default-exports the component. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />, // Layout itself failed
    children: [
      {
        errorElement: <RouteError />, // a page failed: keep the sidebar
        children: [
          { index: true, lazy: page(() => import('../features/today/TodayPage')) },
          { path: 'roadmap', lazy: page(() => import('../features/roadmap/RoadmapPage')) },
          { path: 'weeks/:weekId', lazy: page(() => import('../features/week/WeekPage')) },
          { path: 'problems', lazy: page(() => import('../features/problems/ProblemsPage')) },
          { path: 'problems/:id', lazy: page(() => import('../features/problem/ProblemPage')) },
          { path: 'patterns', lazy: page(() => import('../features/patterns/PatternsPage')) },
          { path: 'patterns/:id', lazy: page(() => import('../features/patterns/PatternPage')) },
          { path: 'checkpoints/:id', lazy: page(() => import('../features/checkpoints/CheckpointPage')) },
          { path: 'settings', lazy: page(() => import('../features/settings/SettingsPage')) },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];

export const createAppRouter = () => createHashRouter(routes);
