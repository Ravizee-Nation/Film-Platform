'use client';

import { emptyStudio, parseStoredStudio, studioHasContent, type StudioDraft } from '@film/domain';
import { useCallback, useEffect, useState } from 'react';
import { browserStudioStorage, type StudioStorage } from '../../lib/studio-storage';

export interface StudioState {
  draft: StudioDraft;
  /** False until the stored draft has been read (the first render matches the server). */
  loaded: boolean;
  change: (next: StudioDraft | ((current: StudioDraft) => StudioDraft)) => void;
}

/** The studio draft on this device: restored after the first render, saved on every change. */
export function useStudio(storage: StudioStorage = browserStudioStorage): StudioState {
  const [draft, setDraft] = useState<StudioDraft>(emptyStudio);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setDraft(parseStoredStudio(storage.read()));
    setLoaded(true);
  }, [storage]);

  useEffect(() => {
    if (!loaded) return;
    if (studioHasContent(draft)) storage.write(draft);
    else storage.clear();
  }, [draft, loaded, storage]);

  const change = useCallback<StudioState['change']>((next) => setDraft(next), []);
  return { draft, loaded, change };
}
