// System design (TASK-006): its own index and card chunks. Imported only by features/system-design and
// features/settings (ESLint zone), so the SD index never reaches the initial bundle.
import { use } from 'react';
import sd from 'virtual:sd-index';
import { cached } from './hooks';
import type { SdCard, SdIndexItem, SdTopicDoc, SdTopicId, SdTopicMeta, SdWeekRef } from './types';

export const sdPlan = sd.plan;
export const sdItems: SdIndexItem[] = sd.items;
export const sdById = new Map(sdItems.map((i) => [i.id, i]));

const topicTitles = new Map(sdPlan.topics.map((t) => [t.id, t.title]));
export const sdTopicTitle = (id: SdTopicId) => topicTitles.get(id) ?? id;
/**
 * «Где тренировать» (TASK-007): the cards that rely on a topic. sdItems are already in plan order
 * (week, mandatory before extra, number), so the mandatory cards come first and the extra pool last.
 */
export const sdCardsOfTopic = (id: SdTopicId) => sdItems.filter((i) => i.theory.includes(id));
/** How many cards use a topic: shown next to the topic in the theory weeks W0–W5. */
export const sdTopicUsage = (id: SdTopicId) => sdCardsOfTopic(id).length;
/** Topics in plan order (W0 first): the theory list and the neighbours of a topic page. */
export const sdTopicOrder: SdTopicId[] = sdPlan.weeks.flatMap((w) => w.topics);
const topicWeek = new Map(sdPlan.weeks.flatMap((w) => w.topics.map((t) => [t, w.id] as const)));
export const sdTopicWeek = (id: string) => topicWeek.get(id as SdTopicId) ?? null;
/** Status and check date; undefined while the topic has no conspectus. */
export const sdTopicMeta = (id: SdTopicId): SdTopicMeta | undefined => sd.topicDocs[id];
/** How many plan topics already have a conspectus (draft or ready). */
export const sdTopicsReady = sdTopicOrder.filter((t) => sdTopicMeta(t)).length;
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

const topicModules = import.meta.glob<SdTopicDoc>('../../../content/system-design/theory/*.md', {
  query: '?sdtopic',
  import: 'default',
});
const topicLoaders = new Map(
  Object.entries(topicModules).flatMap(([p, load]) => {
    const id = /theory\/(sd-[a-z0-9-]+)\.md$/.exec(p)?.[1];
    return id ? [[id, load] as const] : [];
  }),
);

/** The compiled conspectus (TASK-007), or null while the topic has none. Suspends while its chunk loads. */
export function useSdTopic(id: string): SdTopicDoc | null {
  const load = topicLoaders.get(id);
  return load ? use(cached(`sdtopic:${id}`, load)) : null;
}
