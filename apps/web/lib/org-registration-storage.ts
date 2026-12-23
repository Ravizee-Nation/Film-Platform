import type { OrgRegistration } from '@film/domain';

export interface OrgRegistrationStorage {
  read(): unknown;
  write(draft: OrgRegistration): void;
  clear(): void;
}

const KEY = 'organization-draft';

/** This browser only. Guarded: the form works without storage. */
export const browserOrgRegistrationStorage: OrgRegistrationStorage = {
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
      // Nothing to remove.
    }
  },
};
