import { emptyOnboarding, type OnboardingDraft } from '@film/domain';
import { useCallback, useSyncExternalStore } from 'react';

/** Where the onboarding answers are kept. Injectable so screens can be tested alone. */
export interface OnboardingStore {
  get(): OnboardingDraft;
  set(draft: OnboardingDraft): void;
  subscribe(listener: () => void): () => void;
}

/**
 * In memory only, like the studio draft: the answers last while the app is open.
 * Nothing is written to the phone's storage or sent anywhere.
 */
export function createMemoryOnboardingStore(
  initial: OnboardingDraft = emptyOnboarding(),
): OnboardingStore {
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
export const sessionOnboarding = createMemoryOnboardingStore();

export type OnboardingChange = (next: (current: OnboardingDraft) => OnboardingDraft) => void;

export function useOnboarding(store: OnboardingStore): {
  answers: OnboardingDraft;
  change: OnboardingChange;
} {
  const answers = useSyncExternalStore(store.subscribe, store.get, store.get);
  const change = useCallback<OnboardingChange>((next) => store.set(next(store.get())), [store]);
  return { answers, change };
}
