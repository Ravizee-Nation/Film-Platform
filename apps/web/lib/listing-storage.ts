import type { ListingDraft } from '@film/domain';

/** Where a listing draft is kept. Injectable so tests need no browser storage. */
export interface ListingStorage {
  read(organizationId: string): unknown;
  write(organizationId: string, draft: ListingDraft): void;
  clear(organizationId: string): void;
}

const key = (organizationId: string) => `listing-draft:${organizationId}`;

/** This browser only, one draft per organization. Storage can be unavailable, so every call is guarded. */
export const browserListingStorage: ListingStorage = {
  read(organizationId) {
    try {
      const raw = window.localStorage.getItem(key(organizationId));
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(organizationId, draft) {
    try {
      window.localStorage.setItem(key(organizationId), JSON.stringify(draft));
    } catch {
      // The draft stays in memory for this visit.
    }
  },
  clear(organizationId) {
    try {
      window.localStorage.removeItem(key(organizationId));
    } catch {
      // Nothing to clear.
    }
  },
};
