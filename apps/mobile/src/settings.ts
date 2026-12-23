import { createApiClient, fetchSampleAccount, type SampleAccountResult } from '@film/contracts';
import { defaultPrivacyPrefs, type PrivacyPrefs } from '@film/domain';
import { useSyncExternalStore } from 'react';
import { apiBaseUrl } from './api';

export type AccountLoader = () => Promise<SampleAccountResult>;
export const loadSampleAccount: AccountLoader = () =>
  fetchSampleAccount(createApiClient(apiBaseUrl()));

export interface PrivacyStore {
  get(): PrivacyPrefs;
  set(prefs: PrivacyPrefs): void;
  subscribe(listener: () => void): () => void;
}

/** Privacy choices live in memory: kept while the app is open, sent nowhere. */
export function createMemoryPrivacyStore(
  initial: PrivacyPrefs = defaultPrivacyPrefs(),
): PrivacyStore {
  let prefs = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => prefs,
    set(next) {
      prefs = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
export const sessionPrivacy = createMemoryPrivacyStore();

export function usePrivacy(store: PrivacyStore) {
  const prefs = useSyncExternalStore(store.subscribe, store.get, store.get);
  return { prefs, change: (next: PrivacyPrefs) => store.set(next) };
}
