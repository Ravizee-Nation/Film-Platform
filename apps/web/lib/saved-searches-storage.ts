import type { SavedSearch } from '@film/domain';

/** Where saved searches are kept. Injectable so tests need no browser storage. */
export interface SavedSearchStorage {
  read(): unknown;
  write(searches: SavedSearch[]): void;
}

const KEY = 'saved-searches';

/** This browser only. Storage can be unavailable, so every call is guarded. */
export const browserSavedSearchStorage: SavedSearchStorage = {
  read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(searches) {
    try {
      if (searches.length > 0) window.localStorage.setItem(KEY, JSON.stringify(searches));
      else window.localStorage.removeItem(KEY);
    } catch {
      // The list stays in memory for this visit.
    }
  },
};
