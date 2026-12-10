import { describe, expect, it } from 'vitest';
import type { FeedItem, FeedResponse } from './feed';
import {
  feedReducer,
  formatDuration,
  formatRelativeTime,
  initialFeedState,
  initials,
} from './feed-state';

const item = (id: string): FeedItem => ({
  id,
  kind: 'post',
  author: { id: 'a', name: 'A B', headline: '', type: 'member', verified: false },
  publishedAt: '2026-12-01T10:00:00.000Z',
  body: 'x',
  facts: [],
  stats: { applause: 0, comments: 0 },
  pinned: false,
  synthetic: true,
});
const page = (ids: string[], nextCursor?: string): FeedResponse => ({
  items: ids.map(item),
  demo: true,
  nextCursor,
});

describe('feedReducer', () => {
  const loading = feedReducer(initialFeedState, { type: 'load', filter: 'casting', requestId: 1 });

  it('load resets to loading for the chosen filter', () => {
    expect(loading).toMatchObject({
      status: 'loading',
      filter: 'casting',
      items: [],
      requestId: 1,
    });
  });

  it('loaded with items is ready; with none is empty', () => {
    expect(
      feedReducer(loading, { type: 'loaded', requestId: 1, page: page(['a'], 'c1') }),
    ).toMatchObject({
      status: 'ready',
      nextCursor: 'c1',
      demo: true,
    });
    expect(feedReducer(loading, { type: 'loaded', requestId: 1, page: page([]) }).status).toBe(
      'empty',
    );
  });

  it('failed shows the error state', () => {
    expect(feedReducer(loading, { type: 'failed', requestId: 1 }).status).toBe('error');
  });

  it('ignores responses from before a filter change', () => {
    const changed = feedReducer(loading, { type: 'load', filter: 'jobs', requestId: 2 });
    expect(feedReducer(changed, { type: 'loaded', requestId: 1, page: page(['stale']) })).toBe(
      changed,
    );
    expect(feedReducer(changed, { type: 'failed', requestId: 1 })).toBe(changed);
  });

  it('load more appends without duplicates and keeps items when it fails', () => {
    const ready = feedReducer(loading, {
      type: 'loaded',
      requestId: 1,
      page: page(['a', 'b'], 'c1'),
    });
    const more = feedReducer(ready, { type: 'more' });
    expect(more.more).toBe('loading');
    expect(feedReducer(more, { type: 'more' })).toBe(more);
    const done = feedReducer(more, { type: 'moreLoaded', requestId: 1, page: page(['b', 'c']) });
    expect(done.items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(done).toMatchObject({ more: 'idle', nextCursor: undefined });
    const failed = feedReducer(more, { type: 'moreFailed', requestId: 1 });
    expect(failed).toMatchObject({ more: 'error', status: 'ready' });
    expect(failed.items).toHaveLength(2);
  });

  it('refresh keeps items on screen; success replaces them, failure leaves them', () => {
    const ready = feedReducer(loading, {
      type: 'loaded',
      requestId: 1,
      page: page(['a', 'b'], 'c1'),
    });
    const refreshing = feedReducer(ready, { type: 'refresh', requestId: 2 });
    expect(refreshing).toMatchObject({ status: 'ready', requestId: 2 });
    expect(refreshing.items).toHaveLength(2);
    expect(feedReducer(refreshing, { type: 'failed', requestId: 2 })).toBe(refreshing);
    const fresh = feedReducer(refreshing, { type: 'loaded', requestId: 2, page: page(['z']) });
    expect(fresh.items.map((i) => i.id)).toEqual(['z']);
    // Later requests still work after a failed refresh.
    const again = feedReducer(refreshing, { type: 'load', filter: 'all', requestId: 3 });
    expect(feedReducer(again, { type: 'loaded', requestId: 3, page: page(['q']) }).status).toBe(
      'ready',
    );
  });

  it('load more does nothing without a next page', () => {
    const last = feedReducer(loading, { type: 'loaded', requestId: 1, page: page(['a']) });
    expect(feedReducer(last, { type: 'more' })).toBe(last);
  });
});

describe('formatting', () => {
  const now = new Date('2026-12-10T12:00:00.000Z');
  it('relative time', () => {
    expect(formatRelativeTime('2026-12-10T11:59:40.000Z', now)).toBe('now');
    expect(formatRelativeTime('2026-12-10T11:15:00.000Z', now)).toBe('45m');
    expect(formatRelativeTime('2026-12-10T09:00:00.000Z', now)).toBe('3h');
    expect(formatRelativeTime('2026-12-08T09:00:00.000Z', now)).toBe('2d');
    expect(formatRelativeTime('2026-11-20T09:00:00.000Z', now)).toBe('20 Nov');
    expect(formatRelativeTime('2026-12-11T09:00:00.000Z', now)).toBe('now');
    expect(formatRelativeTime('nonsense', now)).toBe('now');
  });
  it('duration and initials', () => {
    expect(formatDuration(124)).toBe('2:04');
    expect(formatDuration(58)).toBe('0:58');
    expect(initials('Amara Okafor')).toBe('AO');
    expect(initials('Ravizee Nation Agency')).toBe('RA');
    expect(initials('Prince')).toBe('P');
    expect(initials('  ')).toBe('');
  });
});
