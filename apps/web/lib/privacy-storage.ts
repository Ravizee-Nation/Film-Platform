import type { PrivacyPrefs } from '@film/domain';

export interface PrivacyStorage {
  read(): unknown;
  write(prefs: PrivacyPrefs): void;
}

const KEY = 'privacy-prefs';

/** This browser only. Guarded: the page works without storage. */
export const browserPrivacyStorage: PrivacyStorage = {
  read() {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(prefs) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      // The choices stay in memory for this visit.
    }
  },
};
