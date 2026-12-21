import type { OnboardingDraft } from '@film/domain';

/** Where the onboarding answers are kept. Injectable so tests need no browser storage. */
export interface OnboardingStorage {
  read(): unknown;
  write(draft: OnboardingDraft): void;
  clear(): void;
}

const KEY = 'onboarding-draft';

/** This browser only. Storage can be unavailable, so every call is guarded. */
export const browserOnboardingStorage: OnboardingStorage = {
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
      // The answers stay in memory for this visit.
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
