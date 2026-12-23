// Home feed (slice 1): contract, ordering, filters, pagination and the demo-content gate.
import {
  errorResponseSchema,
  feedFilters,
  feedItemDetailSchema,
  feedResponseSchema,
  parseApiEnv,
  type FeedResponse,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_FEED } from '../src/demo/feed';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

async function getFeed(query = '', env?: Parameters<typeof createTestApp>[0]) {
  app = await createTestApp(env);
  const response = await app.inject({ method: 'GET', url: `/v1/feed${query}` });
  return { response, body: response.json() as FeedResponse };
}

describe('GET /v1/feed', () => {
  it('is public, matches the contract and marks every item synthetic', async () => {
    const { response, body } = await getFeed();
    expect(response.statusCode).toBe(200);
    expect(feedResponseSchema.parse(body)).toEqual(body);
    expect(body.demo).toBe(true);
    expect(body.items).toHaveLength(10);
    expect(body.items.every((item) => item.synthetic)).toBe(true);
  });

  it('puts pinned agency news first, then newest first', async () => {
    const { body } = await getFeed('?limit=50');
    expect(body.items[0]).toMatchObject({ pinned: true, kind: 'news', author: { type: 'agency' } });
    const rest = body.items
      .filter((item) => !item.pinned)
      .map((item) => Date.parse(item.publishedAt));
    expect(rest).toEqual([...rest].sort((a, b) => b - a));
  });

  it('pages through every item exactly once with the cursor', async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const { body } = await getFeed(`?limit=7${cursor ? `&cursor=${cursor}` : ''}`);
      seen.push(...body.items.map((item) => item.id));
      cursor = body.nextCursor;
      await app.close();
    } while (cursor);
    expect(seen).toHaveLength(DEMO_FEED.length);
    expect(new Set(seen).size).toBe(DEMO_FEED.length);
  });

  it.each(
    feedFilters
      .filter((filter) => filter.key !== 'all')
      .map((filter) => [filter.key, filter] as const),
  )('filter "%s" returns only its kinds, and at least one item', async (key, filter) => {
    const { body } = await getFeed(`?filter=${key}&limit=50`);
    expect(body.items.length).toBeGreaterThan(0);
    for (const item of body.items) expect(filter.kinds).toContain(item.kind);
  });

  it('rejects an unknown filter, an out-of-range limit and a forged cursor with the standard error', async () => {
    for (const query of ['?filter=everything', '?limit=0', '?limit=500', '?cursor=bm9wZQ']) {
      const { response } = await getFeed(query);
      expect(response.statusCode, query).toBe(400);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
      await app.close();
    }
  });

  it('serves nothing, and says so, when demo content is off', async () => {
    const { response, body } = await getFeed('', { env: { DEMO_CONTENT: 'off' } });
    expect(response.statusCode).toBe(200);
    expect(body).toEqual({ items: [], demo: false });
  });

  it('demo content cannot be switched on in production', () => {
    const base = { DATABASE_URL: 'postgres://u:p@localhost:5432/db', APP_ENV: 'production' };
    expect(() => parseApiEnv({ ...base, DEMO_CONTENT: 'on' })).toThrow(/DEMO_CONTENT/);
    expect(parseApiEnv(base).DEMO_CONTENT).toBe('off');
  });
});

describe('demo feed dataset', () => {
  it('has unique ids, described media and only example.test-free invented content', () => {
    const ids = DEMO_FEED.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of DEMO_FEED) {
      expect(item.id).toMatch(/^demo-feed-\d{3}$/);
      if (item.media) expect(item.media.alt.length).toBeGreaterThan(10);
      expect(JSON.stringify(item)).not.toMatch(/@|https?:\/\//);
    }
  });

  it('never asks applicants for money', () => {
    for (const item of DEMO_FEED)
      expect(`${item.title} ${item.body}`).not.toMatch(/fee to apply|pay to audition/i);
  });
});

describe('GET /v1/feed/:id', () => {
  it('returns one item with its latest comments, oldest first, all marked synthetic', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/v1/feed/demo-feed-001' });
    expect(response.statusCode).toBe(200);
    const detail = feedItemDetailSchema.parse(response.json());
    expect(detail.item.id).toBe('demo-feed-001');
    expect(detail.demo).toBe(true);
    expect(detail.comments).toHaveLength(4);
    expect(detail.item.stats.comments).toBeGreaterThan(4);
    const times = detail.comments.map((comment) => Date.parse(comment.postedAt));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times[0]).toBeGreaterThan(Date.parse(detail.item.publishedAt));
    expect(detail.comments.every((comment) => comment.synthetic)).toBe(true);
    expect(detail.comments.some((comment) => comment.author.id === detail.item.author.id)).toBe(
      false,
    );
  });

  it('never shows more comments than the item has, and is stable between requests', async () => {
    app = await createTestApp();
    const list = feedResponseSchema.parse(
      (await app.inject({ method: 'GET', url: '/v1/feed?limit=50' })).json(),
    );
    for (const item of list.items) {
      const first = await app.inject({ method: 'GET', url: `/v1/feed/${item.id}` });
      const detail = feedItemDetailSchema.parse(first.json());
      expect(detail.comments.length).toBe(Math.min(item.stats.comments, 4));
      const again = feedItemDetailSchema.parse(
        (await app.inject({ method: 'GET', url: `/v1/feed/${item.id}` })).json(),
      );
      expect(again.comments.map((comment) => comment.body)).toEqual(
        detail.comments.map((comment) => comment.body),
      );
    }
  });

  it('is a 404 for an unknown item, and for every item when demo content is off', async () => {
    app = await createTestApp();
    const missing = await app.inject({ method: 'GET', url: '/v1/feed/demo-feed-999' });
    expect(missing.statusCode).toBe(404);
    expect(errorResponseSchema.parse(missing.json()).error.code).toBe('NOT_FOUND');
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await app.inject({ method: 'GET', url: '/v1/feed/demo-feed-001' })).statusCode).toBe(
      404,
    );
  });

  it('has no route that posts, comments or reacts', async () => {
    app = await createTestApp();
    for (const [method, url] of [
      ['POST', '/v1/feed'],
      ['POST', '/v1/feed/demo-feed-001/comments'],
      ['POST', '/v1/feed/demo-feed-001/applause'],
      ['DELETE', '/v1/feed/demo-feed-001'],
    ] as const) {
      expect((await app.inject({ method, url, payload: {} })).statusCode).toBe(404);
    }
  });
});
