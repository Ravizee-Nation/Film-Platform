'use client';

import type { FeedPage, FeedPageResult } from '@film/contracts';
import {
  feedFilters,
  feedReducer,
  initialFeedState,
  type FeedFilterKey,
  type FeedState,
} from '@film/domain';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { FeedCard } from './FeedCard';
import { LoadingState, StateMessage } from './StateViews';

export type FeedLoader = (query: {
  filter: FeedFilterKey;
  cursor?: string;
}) => Promise<FeedPageResult>;

const PAGE_SIZE = 6;

/** Loads a page through the same-origin proxy route. Never throws. */
export const loadFeedPage: FeedLoader = async ({ filter, cursor }) => {
  try {
    const params = new URLSearchParams({ filter, limit: String(PAGE_SIZE) });
    if (cursor) params.set('cursor', cursor);
    const response = await fetch(`/api/feed?${params}`);
    return (await response.json()) as FeedPageResult;
  } catch {
    return { ok: false };
  }
};

function stateFrom(initial: FeedPage | null): FeedState {
  if (!initial) return { ...initialFeedState, status: 'error' };
  return feedReducer(initialFeedState, { type: 'loaded', requestId: 0, page: initial });
}

/**
 * The Home feed: filter chips, cards, load more, and every state (loading, empty,
 * error with retry, load-more failure). `initial` is rendered on the server.
 */
export function HomeFeed({
  initial,
  load = loadFeedPage,
}: {
  initial: FeedPage | null;
  load?: FeedLoader;
}) {
  const [state, dispatch] = useReducer(feedReducer, initial, stateFrom);
  const [now, setNow] = useState(() => new Date());
  const request = useRef(state.requestId);

  const reload = useCallback(
    async (filter: FeedFilterKey) => {
      const requestId = (request.current += 1);
      dispatch({ type: 'load', filter, requestId });
      const result = await load({ filter });
      setNow(new Date());
      dispatch(
        result.ok
          ? { type: 'loaded', requestId, page: result.page }
          : { type: 'failed', requestId },
      );
    },
    [load],
  );

  const loadMore = useCallback(async () => {
    if (!state.nextCursor) return;
    const requestId = request.current;
    dispatch({ type: 'more' });
    const result = await load({ filter: state.filter, cursor: state.nextCursor });
    dispatch(
      result.ok
        ? { type: 'moreLoaded', requestId, page: result.page }
        : { type: 'moreFailed', requestId },
    );
  }, [load, state.filter, state.nextCursor]);

  // Keep the reducer's request counter and ours in step after a server-rendered start.
  useEffect(() => {
    request.current = Math.max(request.current, state.requestId);
  }, [state.requestId]);

  const activeLabel = feedFilters.find((filter) => filter.key === state.filter)!.label;

  return (
    <div className="stack">
      {state.demo ? (
        <p className="banner" role="note">
          Demonstration content. Every person, organization and opportunity shown is fictional.
          Posting, applause and comments arrive with member accounts.
        </p>
      ) : null}
      <div className="chips" role="group" aria-label="Filter the feed">
        {feedFilters.map((filter) => (
          <button
            key={filter.key}
            type="button"
            className="chip"
            aria-pressed={state.filter === filter.key}
            onClick={() => void reload(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {state.status === 'loading' ? <LoadingState label="Loading the feed" /> : null}

      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't load the feed"
          body="Check your connection and try again. Nothing was lost."
          action={
            <button type="button" className="button" onClick={() => void reload(state.filter)}>
              Try again
            </button>
          }
        />
      ) : null}

      {state.status === 'empty' ? (
        <StateMessage
          title={
            state.filter === 'all'
              ? 'Nothing here yet'
              : `No ${activeLabel.toLowerCase()} right now`
          }
          body={
            state.filter === 'all'
              ? 'News, casting calls, jobs and updates will appear here as they are published.'
              : 'Try another filter, or check back soon.'
          }
          action={
            state.filter === 'all' ? undefined : (
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void reload('all')}
              >
                Show everything
              </button>
            )
          }
        />
      ) : null}

      {state.status === 'ready' ? (
        <>
          <div
            className="stack"
            role="feed"
            aria-label={`${activeLabel} feed`}
            aria-busy={state.more === 'loading'}
          >
            {state.items.map((item) => (
              <FeedCard key={item.id} item={item} now={now} />
            ))}
          </div>
          {state.more === 'error' ? (
            <p role="alert" className="muted">
              We couldn't load more. The items above are still here.
            </p>
          ) : null}
          {state.nextCursor ? (
            <button
              type="button"
              className="button button--secondary"
              disabled={state.more === 'loading'}
              onClick={() => void loadMore()}
            >
              {state.more === 'loading'
                ? 'Loading…'
                : state.more === 'error'
                  ? 'Try loading more again'
                  : 'Load more'}
            </button>
          ) : (
            <p className="muted small" role="status">
              You're all caught up.
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}
