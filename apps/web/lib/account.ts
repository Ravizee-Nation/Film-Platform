import { fetchSampleAccount } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

/** The fictional member's account overview. One request per page. */
export const loadAccount = cache(() =>
  fetchSampleAccount(serverApiClient(), AbortSignal.timeout(3000)),
);
