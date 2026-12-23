import {
  createApiClient,
  fetchSampleSharing,
  fetchSampleStudio,
  type SampleSharingResult,
  type SampleStudioResult,
} from '@film/contracts';
import { emptyStudio, type StudioDraft } from '@film/domain';
import { useCallback, useSyncExternalStore } from 'react';
import { apiBaseUrl } from './api';

export type SampleLoader = () => Promise<SampleStudioResult>;
export const loadSampleStudio: SampleLoader = () =>
  fetchSampleStudio(createApiClient(apiBaseUrl()));

/** Where the studio draft is kept. Injectable so screens can be tested without shared state. */
export interface StudioStore {
  get(): StudioDraft;
  set(draft: StudioDraft): void;
  subscribe(listener: () => void): () => void;
}

/**
 * The studio lives in memory: it lasts while the app is open and is gone when it is
 * closed. Nothing is written to the phone's storage or sent anywhere. A durable
 * studio arrives with member accounts, when it can be stored against the member.
 */
export function createMemoryStudioStore(initial: StudioDraft = emptyStudio()): StudioStore {
  let draft = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => draft,
    set(next) {
      draft = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
export const sessionStudio = createMemoryStudioStore();

export type StudioChange = (next: StudioDraft | ((current: StudioDraft) => StudioDraft)) => void;

/** The current studio and a way to change it. Every screen showing it stays in step. */
export function useStudio(store: StudioStore): { draft: StudioDraft; change: StudioChange } {
  const draft = useSyncExternalStore(store.subscribe, store.get, store.get);
  const change = useCallback<StudioChange>(
    (next) => store.set(typeof next === 'function' ? next(store.get()) : next),
    [store],
  );
  return { draft, change };
}

export type SharingLoader = () => Promise<SampleSharingResult>;
export const loadSampleSharing: SharingLoader = () =>
  fetchSampleSharing(createApiClient(apiBaseUrl()));
