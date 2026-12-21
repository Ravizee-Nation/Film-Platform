import { fetchOpportunity } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

/** One listing per request, shared by the page and its metadata. */
export const loadOpportunity = cache((id: string) =>
  fetchOpportunity(serverApiClient(), id, AbortSignal.timeout(3000)),
);
