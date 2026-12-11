// System design (TASK-006): its own index and card chunks. Imported only by features/system-design and
// features/settings (ESLint zone), so the SD index never reaches the initial bundle.
import { use } from 'react';
import sd from 'virtual:sd-index';
import { cached } from './hooks';
import type { SdCard, SdIndexItem, SdTopicId, SdWeekRef } from './types';

export const sdPlan = sd.plan;
export const sdItems: SdIndexItem[] = sd.items;
export const sdById = new Map(sdItems.map((i) => [i.id, i]));

const topicTitles = new Map(sdPlan.topics.map((t) => [t.id, t.title]));
export const sdTopicTitle = (id: SdTopicId) => topicTitles.get(id) ?? id;
/** How many cards use a topic: shown next to the topic in the theory weeks W0–W5. */
export const sdTopicUsage = (id: SdTopicId) => sdItems.filter((i) => i.theory.includes(id)).length;
export const sdItemsOfWeek = (week: SdWeekRef) => sdItems.filter((i) => i.week === week);
/** The «Дополнительно» pool by theme, in plan.json order (the build checks every extra card is in one group). */
export const sdExtraGroups = sdPlan.extra.groups.map((g) => ({
  title: g.title, items: g.ids.flatMap((id) => sdById.get(id) ?? []),
}));
const groupOf = new Map(sdExtraGroups.flatMap((g) => g.items.map((i) => [i.id, g.title] as const)));
export const sdGroupTitle = (id: string) => groupOf.get(id) ?? null;

const cardModules = import.meta.glob<SdCard>('../../../content/system-design/cards/*/design.md', {
  query: '?sd',
  import: 'default',
});
const sdLoaders = new Map(
  Object.entries(cardModules).flatMap(([p, load]) => {
    const id = /cards\/(w\d{2}-d\d+|ex-\d{2})-/.exec(p)?.[1];
    return id ? [[id, load] as const] : [];
  }),
);

/** The compiled card (diagrams already SVG, ADR-013). Suspends while its chunk loads. */
export function useSdCard(id: string): SdCard | null {
  const load = sdLoaders.get(id);
  return load ? use(cached(`sd:${id}`, load)) : null;
}
