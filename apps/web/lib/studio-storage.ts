import type { StudioDraft } from '@film/domain';

/** Where the studio draft is kept. Injectable so tests need no browser storage. */
export interface StudioStorage {
  read(): unknown;
  write(draft: StudioDraft): void;
  clear(): void;
}

const KEY = 'studio-draft';

/**
 * This browser only. Storage can be unavailable (private windows, blocked site data),
 * so every call is guarded and the studio works without it.
 */
export const browserStudioStorage: StudioStorage = {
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
