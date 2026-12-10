import {
  createApiClient,
  fetchFeedPage,
  type FeedPageResult,
  type FeedQuery,
} from '@film/contracts';
import type { FeedFilterKey } from '@film/domain';
import { apiBaseUrl } from './api';

export type FeedLoader = (query: {
  filter: FeedFilterKey;
  cursor?: string;
}) => Promise<FeedPageResult>;

export const FEED_PAGE_SIZE = 8;

/** Loads a page of the Home feed from the API. Never throws. */
export const loadFeedPage: FeedLoader = ({ filter, cursor }) =>
  fetchFeedPage(createApiClient(apiBaseUrl()), {
    filter: filter as FeedQuery['filter'],
    cursor,
    limit: FEED_PAGE_SIZE,
  });
