import {
  addSavedSearch,
  removeSavedSearch,
  toggleSavedListing,
  type SavedSearch,
  type SearchFilters,
} from '@film/domain';
import { useSyncExternalStore } from 'react';

/**
 * What a person saves in the phone app: Discover searches and listings. Both live in
 * memory: they last while the app is open and are gone when it is closed. Nothing is
 * written to the phone's storage or sent anywhere. Durable lists arrive with member
 * accounts, when they can be stored against the member.
 */
export interface SavedStore<T> {
  get(): T;
  set(next: T): void;
  subscribe(listener: () => void): () => void;
}

export function createSavedStore<T>(initial: T): SavedStore<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type SavedSearchStore = SavedStore<SavedSearch[]>;
export type SavedListingStore = SavedStore<string[]>;
export const sessionSavedSearches: SavedSearchStore = createSavedStore<SavedSearch[]>([]);
export const sessionSavedListings: SavedListingStore = createSavedStore<string[]>([]);

const useStore = <T>(store: SavedStore<T>) =>
  useSyncExternalStore(store.subscribe, store.get, store.get);

let nextId = 0;

export function useSavedSearches(store: SavedSearchStore = sessionSavedSearches) {
  const saved = useStore(store);
  return {
    saved,
    save: (filters: SearchFilters) =>
      store.set(addSavedSearch(store.get(), filters, `ss-${(nextId += 1)}`, new Date())),
    remove: (id: string) => store.set(removeSavedSearch(store.get(), id)),
  };
}

export function useSavedListings(store: SavedListingStore = sessionSavedListings) {
  const saved = useStore(store);
  return { saved, toggle: (id: string) => store.set(toggleSavedListing(store.get(), id)) };
}

export const SAVED_ON_PHONE_NOTE =
  'Kept while the app is open and cleared when it closes. Nothing is sent, and no alert is raised. Lists that stay with you arrive with member accounts.';
