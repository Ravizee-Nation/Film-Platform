import { describe, expect, it } from 'vitest';
import {
  feedFilters,
  feedItemKinds,
  feedKindLabels,
  feedQuerySchema,
  filtersForKind,
} from './feed';

describe('feed contract', () => {
  it('every item kind has a label and appears in "all" plus at least one other filter', () => {
    for (const kind of feedItemKinds) {
      expect(feedKindLabels[kind]).toBeTruthy();
      const filters = filtersForKind(kind);
      expect(filters[0]).toBe('all');
      expect(filters.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('filters are unique and "all" comes first', () => {
    const keys = feedFilters.map((filter) => filter.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys[0]).toBe('all');
  });

  it('query defaults to the "all" filter and 10 items; rejects bad limits and filters', () => {
    expect(feedQuerySchema.parse({})).toEqual({ filter: 'all', limit: 10 });
    expect(feedQuerySchema.safeParse({ limit: '0' }).success).toBe(false);
    expect(feedQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
    expect(feedQuerySchema.safeParse({ filter: 'nonsense' }).success).toBe(false);
    expect(feedQuerySchema.parse({ filter: 'casting', limit: '5' })).toEqual({
      filter: 'casting',
      limit: 5,
    });
  });
});
