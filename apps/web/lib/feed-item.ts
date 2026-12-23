import { fetchFeedItem } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

/** One feed item per request, shared by the page and its metadata. */
export const loadFeedItem = cache((id: string) =>
  fetchFeedItem(serverApiClient(), id, AbortSignal.timeout(3000)),
);
