import type { OpportunityDetail } from '@film/contracts';
import { useCallback, useEffect, useState } from 'react';
import type { OpportunityDetailLoader } from '../opportunities';

export type OpportunityState =
  | { status: 'loading' }
  | { status: 'ready'; opportunity: OpportunityDetail }
  | { status: 'not_found' }
  | { status: 'unavailable' };

/** Loads one listing and exposes a retry. Shared by the listing and application screens. */
export function useOpportunity(id: string, load: OpportunityDetailLoader) {
  const [state, setState] = useState<OpportunityState>({ status: 'loading' });
  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await load(id);
    setState(
      result.ok ? { status: 'ready', opportunity: result.opportunity } : { status: result.reason },
    );
  }, [id, load]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { state, reload };
}
