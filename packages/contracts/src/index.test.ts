import { describe, expect, it, vi } from 'vitest';
import {
  createApiClient,
  fetchDiscoverPage,
  fetchFeedPage,
  fetchOpportunities,
  fetchOpportunity,
  fetchOrganization,
  fetchProject,
  fetchSampleApplication,
  fetchSampleAccount,
  fetchSampleConnections,
  fetchSampleInvestorOverview,
  fetchSampleInvestorProject,
  fetchSamplePitchRequests,
  fetchSampleApplications,
  fetchSampleSharing,
  fetchPersonProfile,
  fetchSampleConversation,
  fetchSampleApplicant,
  fetchSampleApplicants,
  fetchSampleInbox,
  fetchSampleMemberships,
  fetchSampleNotifications,
  fetchSampleOrganizationInbox,
  fetchSampleOrganizationThread,
  fetchSampleShortlist,
  fetchSampleShortlists,
  fetchSampleStudio,
  fetchSampleWorkspaceReport,
  fetchSampleWorkspace,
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

describe('sample inbox and notifications', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const serving = (path: string, body: unknown) =>
    createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        expect(new URL(request.url).pathname).toBe(path);
        expect(request.method).toBe('GET');
        return json(body);
      },
    });
  const off = createApiClient('http://api.test', {
    fetch: async () => json({ error: { code: 'NOT_FOUND', message: 'x', requestId: 'r' } }, 404),
  });
  const broken = createApiClient('http://api.test', {
    fetch: async () => {
      throw new Error('offline');
    },
  });

  it('loads the inbox, one conversation by id, and notifications', async () => {
    const inbox = { viewer: { name: 'Lena Park', profileId: 'mem-lena' }, conversations: [] };
    expect(await fetchSampleInbox(serving('/v1/messages/sample', inbox))).toEqual({
      ok: true,
      inbox,
    });
    const conversation = { id: 'con a/b', messages: [] };
    expect(
      await fetchSampleConversation(
        serving('/v1/messages/sample/con%20a%2Fb', conversation),
        'con a/b',
      ),
    ).toEqual({ ok: true, conversation });
    const page = { viewer: inbox.viewer, notifications: [] };
    expect(await fetchSampleNotifications(serving('/v1/notifications/sample', page))).toEqual({
      ok: true,
      page,
    });
  });

  it('tells "switched off" apart from "could not load", and never throws', async () => {
    expect(await fetchSampleInbox(off)).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleConversation(off, 'x')).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleNotifications(off)).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleInbox(broken)).toEqual({ ok: false, reason: 'unavailable' });
    expect(await fetchSampleConversation(broken, 'x')).toEqual({
      ok: false,
      reason: 'unavailable',
    });
    expect(await fetchSampleNotifications(broken)).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('sample workspace', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('loads memberships, and a workspace for the default seat or a chosen one', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        seen.push(`${request.method} ${url.pathname}${url.search}`);
        return json({ marker: url.pathname });
      },
    });
    expect(await fetchSampleMemberships(client)).toEqual({
      ok: true,
      page: { marker: '/v1/workspace/sample' },
    });
    expect((await fetchSampleWorkspace(client, 'org a')).ok).toBe(true);
    expect((await fetchSampleWorkspace(client, 'org-1', 'reviewer')).ok).toBe(true);
    expect(seen).toEqual([
      'GET /v1/workspace/sample',
      'GET /v1/workspace/sample/org%20a',
      'GET /v1/workspace/sample/org-1?as=reviewer',
    ]);
  });

  it('tells "not there" apart from "could not load", and never throws', async () => {
    const off = createApiClient('http://api.test', {
      fetch: async () => json({ error: { code: 'NOT_FOUND', message: 'x', requestId: 'r' } }, 404),
    });
    const broken = createApiClient('http://api.test', {
      fetch: async () => {
        throw new Error('offline');
      },
    });
    expect(await fetchSampleMemberships(off)).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleWorkspace(off, 'x')).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleMemberships(broken)).toEqual({ ok: false, reason: 'unavailable' });
    expect(await fetchSampleWorkspace(broken, 'x')).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('sample applicants', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const address = { organizationId: 'org-1', listingId: 'opp 1' };

  it('loads a board and one application, passing the viewpoint only when given', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        seen.push(`${request.method} ${url.pathname}${url.search}`);
        return json({ ok: true });
      },
    });
    expect((await fetchSampleApplicants(client, address)).ok).toBe(true);
    expect((await fetchSampleApplicant(client, { ...address, as: 'reviewer' }, 'apl-2')).ok).toBe(
      true,
    );
    expect(seen).toEqual([
      'GET /v1/workspace/sample/org-1/listings/opp%201/applicants',
      'GET /v1/workspace/sample/org-1/listings/opp%201/applicants/apl-2?as=reviewer',
    ]);
  });

  it('tells "not there" apart from "could not load", and never throws', async () => {
    const off = createApiClient('http://api.test', {
      fetch: async () => json({ error: { code: 'NOT_FOUND', message: 'x', requestId: 'r' } }, 404),
    });
    const broken = createApiClient('http://api.test', {
      fetch: async () => {
        throw new Error('offline');
      },
    });
    expect(await fetchSampleApplicants(off, address)).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleApplicant(off, address, 'a')).toEqual({
      ok: false,
      reason: 'not_found',
    });
    expect(await fetchSampleApplicants(broken, address)).toEqual({
      ok: false,
      reason: 'unavailable',
    });
    expect(await fetchSampleApplicant(broken, address, 'a')).toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });
});

describe('sample shortlists', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('loads the lists and one list, passing the viewpoint only when given', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        seen.push(`${request.method} ${url.pathname}${url.search}`);
        return json({ ok: true });
      },
    });
    expect((await fetchSampleShortlists(client, 'org-1')).ok).toBe(true);
    expect((await fetchSampleShortlist(client, 'org-1', 'sl 1', 'reviewer')).ok).toBe(true);
    expect(seen).toEqual([
      'GET /v1/workspace/sample/org-1/shortlists',
      'GET /v1/workspace/sample/org-1/shortlists/sl%201?as=reviewer',
    ]);
  });

  it('tells "not there" apart from "could not load", and never throws', async () => {
    const off = createApiClient('http://api.test', {
      fetch: async () => json({ error: { code: 'NOT_FOUND', message: 'x', requestId: 'r' } }, 404),
    });
    const broken = createApiClient('http://api.test', {
      fetch: async () => {
        throw new Error('offline');
      },
    });
    expect(await fetchSampleShortlists(off, 'o')).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleShortlist(off, 'o', 's')).toEqual({ ok: false, reason: 'not_found' });
    expect(await fetchSampleShortlists(broken, 'o')).toEqual({ ok: false, reason: 'unavailable' });
    expect(await fetchSampleShortlist(broken, 'o', 's')).toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });
});

describe('sample organization inbox and reports', () => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('asks for the inbox, one conversation and the report, passing the viewpoint only when given', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        seen.push(`${request.method} ${url.pathname}${url.search}`);
        return json({ ok: true });
      },
    });
    expect((await fetchSampleOrganizationInbox(client, 'org-1')).ok).toBe(true);
    expect((await fetchSampleOrganizationThread(client, 'org-1', 'th 1', 'owner')).ok).toBe(true);
    expect((await fetchSampleWorkspaceReport(client, 'org-1', 'admin')).ok).toBe(true);
    expect(seen).toEqual([
      'GET /v1/workspace/sample/org-1/inbox',
      'GET /v1/workspace/sample/org-1/inbox/th%201?as=owner',
      'GET /v1/workspace/sample/org-1/reports?as=admin',
    ]);
  });

  it('tells "not there" apart from "could not load", and never throws', async () => {
    const off = createApiClient('http://api.test', {
      fetch: async () => json({ error: { code: 'NOT_FOUND', message: 'x', requestId: 'r' } }, 404),
    });
    const broken = createApiClient('http://api.test', {
      fetch: async () => {
        throw new Error('offline');
      },
    });
    const notFound = { ok: false, reason: 'not_found' };
    const unavailable = { ok: false, reason: 'unavailable' };
    expect(await fetchSampleOrganizationInbox(off, 'o')).toEqual(notFound);
    expect(await fetchSampleOrganizationThread(off, 'o', 't')).toEqual(notFound);
    expect(await fetchSampleWorkspaceReport(off, 'o')).toEqual(notFound);
    expect(await fetchSampleOrganizationInbox(broken, 'o')).toEqual(unavailable);
    expect(await fetchSampleOrganizationThread(broken, 'o', 't')).toEqual(unavailable);
    expect(await fetchSampleWorkspaceReport(broken, 'o')).toEqual(unavailable);
  });
});

describe('applications, project and organization helpers', () => {
  const respond = (status: number, body: unknown = {}) =>
    createApiClient('http://api.test', {
      fetch: vi.fn(
        async () =>
          new Response(JSON.stringify(body), {
            status,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    });
  const offline = createApiClient('http://api.test', {
    fetch: vi.fn(async () => {
      throw new TypeError('offline');
    }),
  });
  const cases = [
    [
      'applications',
      (c: ReturnType<typeof createApiClient>) => fetchSampleApplications(c),
      'applications',
    ],
    [
      'one application',
      (c: ReturnType<typeof createApiClient>) => fetchSampleApplication(c, 'a'),
      'detail',
    ],
    ['a project', (c: ReturnType<typeof createApiClient>) => fetchProject(c, 'p'), 'project'],
    ['sharing', (c: ReturnType<typeof createApiClient>) => fetchSampleSharing(c), 'sharing'],
    ['account', (c: ReturnType<typeof createApiClient>) => fetchSampleAccount(c), 'account'],
    ['overview', (c: ReturnType<typeof createApiClient>) => fetchSampleConnections(c), 'overview'],
    [
      'overview',
      (c: ReturnType<typeof createApiClient>) => fetchSampleInvestorOverview(c),
      'overview',
    ],
    [
      'detail',
      (c: ReturnType<typeof createApiClient>) => fetchSampleInvestorProject(c, 'p'),
      'detail',
    ],
    ['page', (c: ReturnType<typeof createApiClient>) => fetchSamplePitchRequests(c), 'page'],
    [
      'an organization',
      (c: ReturnType<typeof createApiClient>) => fetchOrganization(c, 'o'),
      'organization',
    ],
  ] as const;

  it.each(cases)(
    '%s: returns the body, and tells not-found from unavailable',
    async (_n, call, key) => {
      expect(await call(respond(200, { marker: 1 }))).toEqual({ ok: true, [key]: { marker: 1 } });
      expect(await call(respond(404))).toEqual({ ok: false, reason: 'not_found' });
      expect(await call(respond(500))).toEqual({ ok: false, reason: 'unavailable' });
      expect(await call(offline)).toEqual({ ok: false, reason: 'unavailable' });
    },
  );

  it('asks for the id it was given', async () => {
    const fetchMock = vi.fn(async (request: Request) => {
      expect(request.url).toBe('http://api.test/v1/projects/proj-salt-road');
      return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    });
    await fetchProject(createApiClient('http://api.test', { fetch: fetchMock }), 'proj-salt-road');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
