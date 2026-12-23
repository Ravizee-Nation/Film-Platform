import { fetchSampleSharing } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

/** Who can open the fictional member's work. One request per page. */
export const loadSharing = cache(() =>
  fetchSampleSharing(serverApiClient(), AbortSignal.timeout(3000)),
);
