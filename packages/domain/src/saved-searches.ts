import { z } from 'zod';
import {
  describeDiscoverQuery,
  disciplineGroupKeySchema,
  discoverTypeSchema,
  type DiscoverQuery,
} from './directory';

/**
 * Saved Discover searches. Until accounts exist they are kept on the device only:
 * nothing is sent, and no alert is raised when new results appear.
 */
export type SearchFilters = Pick<DiscoverQuery, 'type' | 'q' | 'group' | 'location' | 'available'>;

export const SAVED_SEARCHES_MAX = 20;

export const savedSearchSchema = z.object({
  id: z.string().min(1).max(64),
  type: discoverTypeSchema,
  q: z.string().trim().min(1).max(80).optional(),
  group: disciplineGroupKeySchema.optional(),
  location: z.string().trim().min(1).max(60).optional(),
  available: z.literal('true').optional(),
  savedAt: z.iso.datetime(),
});
export type SavedSearch = z.infer<typeof savedSearchSchema>;

/** The filters that matter for a type, with empty values dropped. */
export function normalizeFilters(filters: SearchFilters): SearchFilters {
  const people = filters.type === 'people';
  return {
    type: filters.type,
    ...(filters.q?.trim() ? { q: filters.q.trim() } : {}),
    ...(people && filters.group ? { group: filters.group } : {}),
    ...(filters.location ? { location: filters.location } : {}),
    ...(people && filters.available === 'true' ? { available: 'true' as const } : {}),
  };
}

/** The query string for a search; empty for the default search. */
export function searchQueryString(filters: SearchFilters): string {
  const { type, ...rest } = normalizeFilters(filters);
  const params = new URLSearchParams();
  if (type !== 'people') params.set('type', type);
  for (const key of ['q', 'group', 'location', 'available'] as const) {
    const value = rest[key];
    if (value) params.set(key, value);
  }
  return params.toString();
}

export const sameSearch = (a: SearchFilters, b: SearchFilters) =>
  a.type === b.type && searchQueryString(a) === searchQueryString(b);

export const isSearchSaved = (saved: readonly SavedSearch[], filters: SearchFilters) =>
  saved.some((search) => sameSearch(search, filters));

/** Whether there is anything worth saving: the default "all people" search is not. */
export const canSaveSearch = (filters: SearchFilters) =>
  filters.type !== 'people' || searchQueryString(filters) !== '';

/** Reads what the device holds. Broken entries are dropped; the rest are kept. */
export function parseSavedSearches(value: unknown): SavedSearch[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: SavedSearch[] = [];
  for (const entry of value) {
    const parsed = savedSearchSchema.safeParse(entry);
    if (!parsed.success || seen.has(parsed.data.id)) continue;
    seen.add(parsed.data.id);
    result.push(parsed.data);
  }
  return result.slice(0, SAVED_SEARCHES_MAX);
}

/** Adds the search to the front. Saving the same search twice changes nothing. */
export function addSavedSearch(
  saved: readonly SavedSearch[],
  filters: SearchFilters,
  id: string,
  now: Date,
): SavedSearch[] {
  if (!canSaveSearch(filters) || isSearchSaved(saved, filters)) return [...saved];
  const entry = savedSearchSchema.parse({
    ...normalizeFilters(filters),
    id,
    savedAt: now.toISOString(),
  });
  return [entry, ...saved].slice(0, SAVED_SEARCHES_MAX);
}

export const removeSavedSearch = (saved: readonly SavedSearch[], id: string) =>
  saved.filter((search) => search.id !== id);

/** The name shown for a saved search, e.g. `People: Performance, in Leeds`. */
export const savedSearchLabel = (search: SearchFilters) => describeDiscoverQuery(search);

export const savedSearchHref = (search: SearchFilters) => {
  const query = searchQueryString(search);
  return query ? `/discover?${query}` : '/discover';
};
