import { describe, expect, it } from 'vitest';
import {
  addSavedSearch,
  canSaveSearch,
  isSearchSaved,
  parseSavedSearches,
  removeSavedSearch,
  SAVED_SEARCHES_MAX,
  savedSearchHref,
  savedSearchLabel,
  searchQueryString,
} from './saved-searches';

const NOW = new Date('2026-12-23T10:00:00.000Z');

describe('saved searches', () => {
  it('builds the same address the Discover page uses, dropping filters that do not apply', () => {
    expect(searchQueryString({ type: 'people' })).toBe('');
    expect(
      searchQueryString({
        type: 'people',
        q: ' gaffer ',
        group: 'crew',
        location: 'Leeds',
        available: 'true',
      }),
    ).toBe('q=gaffer&group=crew&location=Leeds&available=true');
    // Discipline and availability are people-only.
    expect(searchQueryString({ type: 'projects', group: 'crew', available: 'true' })).toBe(
      'type=projects',
    );
    expect(savedSearchHref({ type: 'organizations', location: 'Glasgow' })).toBe(
      '/discover?type=organizations&location=Glasgow',
    );
  });

  it('does not save the default search, and saves a search only once', () => {
    expect(canSaveSearch({ type: 'people' })).toBe(false);
    expect(canSaveSearch({ type: 'projects' })).toBe(true);
    const one = addSavedSearch([], { type: 'people', q: 'editor' }, 'a', NOW);
    expect(one).toHaveLength(1);
    expect(savedSearchLabel(one[0]!)).toBe('People: matching "editor"');
    expect(addSavedSearch(one, { type: 'people', q: ' editor ' }, 'b', NOW)).toEqual(one);
    expect(addSavedSearch(one, { type: 'people' }, 'c', NOW)).toEqual(one);
    expect(isSearchSaved(one, { type: 'people', q: 'editor' })).toBe(true);
    expect(isSearchSaved(one, { type: 'projects', q: 'editor' })).toBe(false);
  });

  it('puts the newest first, caps the list, and removes by id', () => {
    let saved = addSavedSearch([], { type: 'people', q: 'first' }, 's0', NOW);
    for (let index = 1; index < SAVED_SEARCHES_MAX + 3; index += 1) {
      saved = addSavedSearch(saved, { type: 'people', q: `term ${index}` }, `s${index}`, NOW);
    }
    expect(saved).toHaveLength(SAVED_SEARCHES_MAX);
    expect(saved[0]!.q).toBe(`term ${SAVED_SEARCHES_MAX + 2}`);
    expect(removeSavedSearch(saved, saved[0]!.id)).toHaveLength(SAVED_SEARCHES_MAX - 1);
  });

  it('keeps good stored entries and drops broken or repeated ones', () => {
    const good = { id: 'a', type: 'people', q: 'editor', savedAt: NOW.toISOString() };
    expect(
      parseSavedSearches([
        good,
        { ...good },
        { id: 'b', type: 'films' },
        'nonsense',
        { ...good, id: 'c', q: 'x'.repeat(81) },
      ]),
    ).toEqual([good]);
    expect(parseSavedSearches('nope')).toEqual([]);
    expect(parseSavedSearches(null)).toEqual([]);
  });
});
