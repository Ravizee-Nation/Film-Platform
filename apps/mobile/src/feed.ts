import {
  createApiClient,
  fetchFeedItem,
  fetchFeedPage,
  type FeedItemResult,
  type FeedPageResult,
  type FeedQuery,
} from '@film/contracts';
import { emptyPostDraft, type FeedFilterKey, type PostDraft } from '@film/domain';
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

export type FeedItemLoader = (id: string) => Promise<FeedItemResult>;

/** Loads one feed item with its latest comments. Never throws. */
export const loadFeedItem: FeedItemLoader = (id) =>
  fetchFeedItem(createApiClient(apiBaseUrl()), id);

/** Where an unfinished post is kept: in memory, so it lasts while the app is open. */
export interface PostDraftStore {
  read(): PostDraft;
  write(draft: PostDraft): void;
}
let kept: PostDraft = emptyPostDraft();
export const memoryPostDraft: PostDraftStore = {
  read: () => kept,
  write: (draft) => {
    kept = draft;
  },
};
