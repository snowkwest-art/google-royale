import { describe, expect, it } from 'vitest';
import { sdCardsOfTopic, sdTopicMeta, sdTopicOrder, sdTopicUsage, sdTopicWeek } from './sd';

// TASK-007: the theory topics at runtime, on the real content.
describe('SD theory topics', () => {
  it('orders the 23 topics by plan week and knows each one’s week', () => {
    expect(sdTopicOrder).toHaveLength(23);
    expect(sdTopicOrder.slice(0, 3)).toEqual(['sd-google-round', 'sd-radio', 'sd-component-api']);
    expect(sdTopicWeek('sd-rendering')).toBe('W1');
    expect(sdTopicWeek('sd-nope')).toBeNull();
  });

  it('lists the cards of a topic: mandatory in plan order, then extra', () => {
    const cards = sdCardsOfTopic('sd-radio');
    expect(cards).toHaveLength(24);
    expect(sdTopicUsage('sd-radio')).toBe(24);
    expect(cards[0].id).toBe('w00-d1');
    const firstExtra = cards.findIndex((c) => c.tier === 'extra');
    expect(firstExtra).toBeGreaterThan(0);
    expect(cards.slice(firstExtra).every((c) => c.tier === 'extra')).toBe(true);
    expect(cards.map((c) => c.order)).toEqual([...cards.map((c) => c.order)].sort((a, b) => a - b));
  });

  it('has meta only for topics with a conspectus', () => {
    expect(sdTopicMeta('sd-radio')?.status).toBe('draft');
    expect(sdTopicMeta('sd-rendering')).toBeUndefined();
  });
});
