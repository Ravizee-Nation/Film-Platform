import { describe, expect, it, vi } from 'vitest';
import { createApiClient, fetchFeedPage } from './index';

describe('createApiClient', () => {
  it('calls the typed health route on the given base URL', async () => {
    const fetchMock = vi.fn(async (request: Request) => {
      expect(request.url).toBe('http://api.test/health');
      return new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const client = createApiClient('http://api.test', { fetch: fetchMock });
    const { data, error } = await client.GET('/health');
    expect(error).toBeUndefined();
    expect(data?.status).toBe('ok');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe('fetchFeedPage', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('requests the filter, cursor and limit and returns the page', async () => {
    const fetchMock = vi.fn(async (request: Request) => {
      const url = new URL(request.url);
      expect(url.pathname).toBe('/v1/feed');
      expect(Object.fromEntries(url.searchParams)).toEqual({
        filter: 'casting',
        cursor: 'abc',
        limit: '5',
      });
      return json({ items: [], demo: true });
    });
    const client = createApiClient('http://api.test', { fetch: fetchMock });
    expect(await fetchFeedPage(client, { filter: 'casting', cursor: 'abc', limit: 5 })).toEqual({
      ok: true,
      page: { items: [], demo: true },
    });
  });

  it('returns ok: false on a server error and on a network failure, without throwing', async () => {
    const failing = createApiClient('http://api.test', {
      fetch: async () =>
        json({ error: { code: 'INTERNAL_ERROR', message: 'x', requestId: 'r' } }, 500),
    });
    expect(await fetchFeedPage(failing)).toEqual({ ok: false });
    const offline = createApiClient('http://api.test', {
      fetch: async () => {
        throw new TypeError('Network request failed');
      },
    });
    expect(await fetchFeedPage(offline)).toEqual({ ok: false });
  });
});
