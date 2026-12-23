/** Where saved listings are kept. Injectable so tests need no browser storage. */
export interface SavedStorage {
  read(): unknown;
  write(ids: string[]): void;
}

const KEY = 'saved-listings';

/** This browser only. Storage can be unavailable, so every call is guarded. */
export const browserSavedStorage: SavedStorage = {
  read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(ids) {
    try {
      if (ids.length > 0) window.localStorage.setItem(KEY, JSON.stringify(ids));
      else window.localStorage.removeItem(KEY);
    } catch {
      // The list stays in memory for this visit.
    }
  },
};
