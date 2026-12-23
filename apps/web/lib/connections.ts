import { fetchSampleConnections } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

/** The fictional member's connections. One request per page. */
export const loadConnections = cache(() =>
  fetchSampleConnections(serverApiClient(), AbortSignal.timeout(3000)),
);
