import { describe, expect, it, vi } from 'vitest';
import {
  createApiClient,
  fetchDiscoverPage,
  fetchFeedPage,
  fetchOpportunities,
  fetchOpportunity,
  fetchPersonProfile,
  fetchSampleStudio,
} from './index';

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

describe('fetchDiscoverPage and fetchPersonProfile', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const error = (code: string, status: number) =>
    json({ error: { code, message: 'x', requestId: 'r' } }, status);

  it('sends the search filters and returns the page', async () => {
    const page = { items: [], total: 0, locations: [], demo: true };
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        expect(url.pathname).toBe('/v1/discover');
        expect(Object.fromEntries(url.searchParams)).toEqual({
          type: 'people',
          q: 'dp',
          group: 'crew',
          available: 'true',
        });
        return json(page);
      },
    });
    expect(
      await fetchDiscoverPage(client, {
        type: 'people',
        q: 'dp',
        group: 'crew',
        available: 'true',
      }),
    ).toEqual({
      ok: true,
      page,
    });
  });

  it('search failures return ok: false', async () => {
    const client = createApiClient('http://api.test', {
      fetch: async () => error('INTERNAL_ERROR', 500),
    });
    expect(await fetchDiscoverPage(client)).toEqual({ ok: false });
  });

  it('a profile distinguishes not found from unavailable', async () => {
    const missing = createApiClient('http://api.test', {
      fetch: async () => error('NOT_FOUND', 404),
    });
    expect(await fetchPersonProfile(missing, 'mem-x')).toEqual({ ok: false, reason: 'not_found' });
    const broken = createApiClient('http://api.test', {
      fetch: async () => error('INTERNAL_ERROR', 500),
    });
    expect(await fetchPersonProfile(broken, 'mem-x')).toEqual({ ok: false, reason: 'unavailable' });
    const offline = createApiClient('http://api.test', {
      fetch: async () => {
        throw new TypeError('offline');
      },
    });
    expect(await fetchPersonProfile(offline, 'mem-x')).toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });

  it('a profile request encodes the id in the path', async () => {
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        expect(new URL(request.url).pathname).toBe('/v1/people/mem-amara');
        return json({ id: 'mem-amara' });
      },
    });
    expect(await fetchPersonProfile(client, 'mem-amara')).toMatchObject({ ok: true });
  });
});

describe('fetchOpportunities and fetchOpportunity', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const error = (code: string, status: number) =>
    json({ error: { code, message: 'x', requestId: 'r' } }, status);
  const offline = createApiClient('http://api.test', {
    fetch: async () => {
      throw new TypeError('offline');
    },
  });

  it('sends the filters and returns the page', async () => {
    const page = { items: [], total: 0, locations: ['London'], demo: true };
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        expect(url.pathname).toBe('/v1/opportunities');
        expect(Object.fromEntries(url.searchParams)).toEqual({
          category: 'casting',
          location: 'London',
          paid: 'true',
          limit: '9',
        });
        return json(page);
      },
    });
    expect(
      await fetchOpportunities(client, {
        category: 'casting',
        location: 'London',
        paid: 'true',
        limit: 9,
      }),
    ).toEqual({ ok: true, page });
  });

  it('list failures return ok: false and never throw', async () => {
    const broken = createApiClient('http://api.test', {
      fetch: async () => error('INTERNAL_ERROR', 500),
    });
    expect(await fetchOpportunities(broken)).toEqual({ ok: false });
    expect(await fetchOpportunities(offline)).toEqual({ ok: false });
  });

  it('detail: returns the listing, and tells "not found" from "unavailable"', async () => {
    const listing = { id: 'opp-1', title: 'A role' };
    const found = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        expect(new URL(request.url).pathname).toBe('/v1/opportunities/opp-1');
        return json(listing);
      },
    });
    expect(await fetchOpportunity(found, 'opp-1')).toEqual({ ok: true, opportunity: listing });
    const missing = createApiClient('http://api.test', {
      fetch: async () => error('NOT_FOUND', 404),
    });
    expect(await fetchOpportunity(missing, 'x')).toEqual({ ok: false, reason: 'not_found' });
    const broken = createApiClient('http://api.test', {
      fetch: async () => error('INTERNAL_ERROR', 500),
    });
    expect(await fetchOpportunity(broken, 'x')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await fetchOpportunity(offline, 'x')).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('fetchSampleStudio', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('returns the studio, and tells "switched off" apart from "could not load"', async () => {
    const studio = { version: 1, name: 'Lena Park', sample: true };
    const found = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        expect(new URL(request.url).pathname).toBe('/v1/studio/sample');
        return json(studio);
      },
    });
    expect(await fetchSampleStudio(found)).toEqual({ ok: true, studio });
    const off = createApiClient('http://api.test', {
      fetch: async () => json({ error: { code: 'NOT_FOUND', message: 'x', requestId: 'r' } }, 404),
    });
    expect(await fetchSampleStudio(off)).toEqual({ ok: false, reason: 'not_found' });
    const broken = createApiClient('http://api.test', {
      fetch: async () => json({ error: { code: 'INTERNAL', message: 'x', requestId: 'r' } }, 500),
    });
    expect(await fetchSampleStudio(broken)).toEqual({ ok: false, reason: 'unavailable' });
    const offline = createApiClient('http://api.test', {
      fetch: async () => {
        throw new TypeError('offline');
      },
    });
    expect(await fetchSampleStudio(offline)).toEqual({ ok: false, reason: 'unavailable' });
  });
});
