import type { PostDraft } from '@film/domain';

/** Where an unfinished post is kept. Injectable so tests need no browser storage. */
export interface PostStorage {
  read(): unknown;
  write(draft: PostDraft): void;
  clear(): void;
}

const KEY = 'post-draft';

/** This browser only. Storage can be unavailable, so every call is guarded. */
export const browserPostStorage: PostStorage = {
  read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(draft) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(draft));
    } catch {
      // The draft stays in memory for this visit.
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      // Nothing to clear.
    }
  },
};
