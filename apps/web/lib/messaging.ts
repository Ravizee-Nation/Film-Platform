import {
  fetchSampleConversation,
  fetchSampleInbox,
  fetchSampleNotifications,
} from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

const timeout = () => AbortSignal.timeout(3000);

export const loadInbox = cache(() => fetchSampleInbox(serverApiClient(), timeout()));
/** One conversation per request, shared by the page and its metadata. */
export const loadConversation = cache((id: string) =>
  fetchSampleConversation(serverApiClient(), id, timeout()),
);
export const loadNotifications = cache(() =>
  fetchSampleNotifications(serverApiClient(), timeout()),
);
