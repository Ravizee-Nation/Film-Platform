'use client';

import {
  emptyOnboarding,
  onboardingHasContent,
  parseStoredOnboarding,
  type OnboardingDraft,
} from '@film/domain';
import { useCallback, useEffect, useState } from 'react';
import { browserOnboardingStorage, type OnboardingStorage } from '../../lib/onboarding-storage';

export interface OnboardingState {
  draft: OnboardingDraft;
  /** False until the stored answers have been read (the first render matches the server). */
  loaded: boolean;
  change: (next: OnboardingDraft | ((current: OnboardingDraft) => OnboardingDraft)) => void;
}

/** Onboarding answers on this device: restored after the first render, saved on every change. */
export function useOnboarding(
  storage: OnboardingStorage = browserOnboardingStorage,
): OnboardingState {
  const [draft, setDraft] = useState<OnboardingDraft>(emptyOnboarding);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setDraft(parseStoredOnboarding(storage.read()));
    setLoaded(true);
  }, [storage]);

  useEffect(() => {
    if (!loaded) return;
    if (onboardingHasContent(draft)) storage.write(draft);
    else storage.clear();
  }, [draft, loaded, storage]);

  const change = useCallback<OnboardingState['change']>((next) => setDraft(next), []);
  return { draft, loaded, change };
}
