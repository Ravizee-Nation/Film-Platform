// Opportunities: browse and detail (slice 4).
import {
  disciplineGroupOf,
  disciplineGroups,
  errorResponseSchema,
  feedResponseSchema,
  formatDate,
  needsRightsConfirmation,
  opportunityCategories,
  opportunityCategoryOf,
  opportunityDetailSchema,
  opportunityListSchema,
  type DiscoverResponse,
  type OpportunityDetail,
  type OpportunityList,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_ORGANIZATIONS } from '../src/demo/directory';
import { DEMO_FEED } from '../src/demo/feed';
import {
  DEMO_OPPORTUNITIES,
  demoOpportunities,
  openOpportunityCount,
} from '../src/demo/opportunities';
import { opportunityRoutes } from '../src/routes/opportunities';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

async function list(query = '', options?: Parameters<typeof createTestApp>[0]) {
  app = await createTestApp(options);
  const response = await app.inject({ method: 'GET', url: `/v1/opportunities${query}` });
  return { response, body: response.json() as OpportunityList };
}
const ids = (body: OpportunityList) => body.items.map((item) => item.id);
const OPEN = DEMO_OPPORTUNITIES.filter((l) => l.closesInDays === undefined || l.closesInDays >= 0);

describe('GET /v1/opportunities', () => {
  it('matches the contract and reports totals, locations and the demo flag', async () => {
    const { response, body } = await list();
    expect(response.statusCode).toBe(200);
    expect(opportunityListSchema.parse(body)).toEqual(body);
    expect(body.items).toHaveLength(12);
    expect(body.total).toBe(DEMO_OPPORTUNITIES.length);
    expect(body.items.every((item) => item.synthetic)).toBe(true);
    expect(body.locations).toEqual([...body.locations].sort());
    expect(body.locations).toContain('Online');
    expect(body.demo).toBe(true);
  });

  it('cards never carry the application form or long description', async () => {
    const { body } = await list('?limit=50');
    for (const item of body.items) {
      for (const field of [
        'description',
        'materials',
        'questions',
        'eligibility',
        'rightsNotice',
      ]) {
        expect(item).not.toHaveProperty(field);
      }
    }
  });

  it('orders by urgency: dated open listings soonest first, then undated, then closed', async () => {
    const { body } = await list('?limit=50');
    const closedAt = body.items.findIndex((item) => item.status === 'closed');
    expect(closedAt).toBe(body.items.length - 1);
    const undatedAt = body.items.findIndex((item) => !item.deadline);
    expect(undatedAt).toBe(closedAt - 1);
    const dated = body.items.slice(0, undatedAt).map((item) => item.deadline!);
    expect(dated).toEqual([...dated].sort());
    expect(body.items[0]!.status).toBe('closing_soon');
    expect(body.items[0]!.id).toBe('opp-ridgeway-session-vocalist');
  });

  it.each(opportunityCategories.filter((c) => c.key !== 'all').map((c) => c.key))(
    'category "%s" returns only listings of that category, and at least one',
    async (category) => {
      const { body } = await list(`?category=${category}&limit=50`);
      expect(body.items.length).toBeGreaterThan(0);
      for (const item of body.items) expect(opportunityCategoryOf(item.kind)).toBe(category);
    },
  );

  it.each(disciplineGroups.map((group) => group.key))(
    'discipline group "%s" returns only listings for it',
    async (group) => {
      const { body } = await list(`?group=${group}&limit=50`);
      expect(body.items.length).toBeGreaterThan(0);
      for (const item of body.items) {
        expect(item.disciplines.some((key) => disciplineGroupOf(key) === group)).toBe(true);
      }
    },
  );

  it('filters by location, paid only and free text, and combines them', async () => {
    const london = (await list('?location=london&limit=50')).body;
    expect(london.items.length).toBeGreaterThan(0);
    expect(london.items.every((item) => item.location === 'London')).toBe(true);
    await app.close();

    const paid = (await list('?paid=true&limit=50')).body;
    expect(paid.items.length).toBeGreaterThan(0);
    expect(paid.items.every((item) => item.compensation === 'paid')).toBe(true);
    await app.close();

    expect(ids((await list('?q=ballroom')).body)).toEqual(['opp-ballroom']);
    await app.close();
    // Matches the organization name and a discipline label, not only the title.
    expect(ids((await list('?q=ridgeway%20vocalist')).body)).toEqual([
      'opp-ridgeway-session-vocalist',
    ]);
    await app.close();
    expect(ids((await list('?q=sécond%20ASSISTANT')).body)).toEqual(['opp-northlight-2ad']);
    await app.close();

    const combined = (await list('?category=casting&location=London&paid=true')).body;
    expect(ids(combined).sort()).toEqual(['opp-ballroom', 'opp-salt-road-mara']);
    await app.close();

    const none = (await list('?q=zeppelin')).body;
    expect(none).toMatchObject({ items: [], total: 0, demo: true });
    expect(none.locations.length).toBeGreaterThan(0);
  });

  it('pages without gaps or repeats', async () => {
    const first = (await list('?limit=5')).body;
    expect(first.nextCursor).toBeDefined();
    await app.close();
    const second = (await list(`?limit=5&cursor=${first.nextCursor}`)).body;
    await app.close();
    const third = (await list(`?limit=5&cursor=${second.nextCursor}`)).body;
    expect(third.nextCursor).toBeUndefined();
    const all = [...ids(first), ...ids(second), ...ids(third)];
    expect(all).toHaveLength(DEMO_OPPORTUNITIES.length);
    expect(new Set(all).size).toBe(all.length);
  });

  it.each([
    '?cursor=garbage',
    '?category=lottery',
    '?group=sports',
    '?paid=maybe',
    '?limit=0',
    '?limit=51',
  ])('rejects %s with the standard validation error', async (query) => {
    const { response } = await list(query);
    expect(response.statusCode).toBe(400);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
  });

  it('serves nothing when demo content is off', async () => {
    const { body } = await list('', { env: { DEMO_CONTENT: 'off' } });
    expect(body).toEqual({ items: [], total: 0, locations: [], demo: false });
    const detail = await app.inject({ method: 'GET', url: '/v1/opportunities/opp-ballroom' });
    expect(detail.statusCode).toBe(404);
  });
});

describe('GET /v1/opportunities/:id', () => {
  async function detail(id: string) {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: `/v1/opportunities/${id}` });
    return { response, body: response.json() as OpportunityDetail };
  }

  it('returns the full listing, matching the contract', async () => {
    const { response, body } = await detail('opp-salt-road-mara');
    expect(response.statusCode).toBe(200);
    expect(opportunityDetailSchema.parse(body)).toEqual(body);
    expect(body.organization).toEqual({
      id: 'org-harbor-lane',
      name: 'Harbor Lane Casting',
      verified: true,
    });
    expect(body.materials.filter((m) => m.required).map((m) => m.key)).toEqual([
      'headshot',
      'self_tape',
      'resume',
    ]);
    expect(body.status).toBe('open');
    expect(body.synthetic).toBe(true);
  });

  it('closed listings stay readable and say they are closed', async () => {
    const { response, body } = await detail('opp-harbor-voices-closed');
    expect(response.statusCode).toBe(200);
    expect(body.status).toBe('closed');
  });

  it('unknown listings return the standard 404', async () => {
    const { response } = await detail('opp-nope');
    expect(response.statusCode).toBe(404);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
  });

  it('rejects an over-long id', async () => {
    const { response } = await detail('x'.repeat(65));
    expect(response.statusCode).toBe(400);
  });
});

describe('listing dates follow the clock', () => {
  it('deadlines are stamped relative to the request time', async () => {
    let clock = new Date('2026-12-21T12:00:00Z');
    app = await createTestApp({
      env: { DEMO_CONTENT: 'off' },
      register: async (instance) => {
        await instance.register(
          async (scope) =>
            scope.register(opportunityRoutes, { demoContent: 'on', now: () => clock }),
          { prefix: '/clock' },
        );
      },
    });
    const read = async () =>
      (
        await app.inject({ method: 'GET', url: '/clock/v1/opportunities/opp-salt-road-mara' })
      ).json() as OpportunityDetail;
    const first = await read();
    expect(first.deadline).toBe('2027-01-18');
    expect(first.status).toBe('open');
    // Demo deadlines are relative to the request, so they move with the clock.
    clock = new Date('2027-03-01T12:00:00Z');
    expect((await read()).deadline).toBe('2027-03-29');
  });
});

describe('synthetic listings', () => {
  const stamped = demoOpportunities(new Date('2026-12-21T12:00:00Z'));

  it('every listing satisfies the contract and has a unique id', () => {
    for (const listing of stamped) {
      expect(opportunityDetailSchema.parse(listing)).toEqual(listing);
    }
    expect(new Set(stamped.map((l) => l.id)).size).toBe(stamped.length);
  });

  it('cover every kind of opportunity', () => {
    const kinds = new Set(stamped.map((l) => l.kind));
    for (const kind of [
      'casting_call',
      'audition',
      'gig',
      'crew_job',
      'collaboration',
      'studio_request',
      'competition',
      'programme',
      'event',
    ]) {
      expect(kinds.has(kind as OpportunityDetail['kind'])).toBe(true);
    }
  });

  it('material and question keys are unique within a listing', () => {
    for (const listing of stamped) {
      const m = listing.materials.map((x) => x.key);
      const q = listing.questions.map((x) => x.key);
      expect(new Set(m).size).toBe(m.length);
      expect(new Set(q).size).toBe(q.length);
    }
  });

  it('every listing that asks for original work says what the recipient may do with it', () => {
    for (const listing of stamped.filter(needsRightsConfirmation)) {
      expect(listing.rightsNotice).toMatch(/stays? yours|keep the copyright/);
      // No listing claims a transfer of ownership.
      expect(listing.rightsNotice).not.toMatch(/assign|transfer|owned by/i);
    }
  });

  it('events are RSVPs with no materials; everything else is an application', () => {
    for (const listing of stamped) {
      if (listing.kind === 'event') {
        expect(listing.applyMode).toBe('rsvp');
        expect(listing.materials).toEqual([]);
      } else {
        expect(listing.applyMode).toBe('application');
      }
    }
  });

  it('no listing is paid-to-apply, and every listing is for adults', () => {
    for (const listing of stamped) {
      expect(`${listing.summary} ${listing.description}`).not.toMatch(
        /entry fee of|application fee of/i,
      );
      expect(listing.eligibility.some((line) => /18/.test(line))).toBe(true);
    }
  });
});

describe('one synthetic world', () => {
  it('every opportunity and event the feed links to exists', () => {
    const known = new Set(DEMO_OPPORTUNITIES.map((l) => l.id));
    const linked = DEMO_FEED.filter(
      (item) => item.link?.type === 'opportunity' || item.link?.type === 'event',
    );
    expect(linked.length).toBeGreaterThan(0);
    for (const item of linked) expect(known.has(item.link!.id)).toBe(true);
  });

  it('feed deadlines and event dates are taken from the listings', async () => {
    app = await createTestApp();
    const feed = feedResponseSchema.parse(
      (await app.inject({ method: 'GET', url: '/v1/feed?limit=50' })).json(),
    );
    const listings = new Map(
      (
        (
          await app.inject({ method: 'GET', url: '/v1/opportunities?limit=50' })
        ).json() as OpportunityList
      ).items.map((item) => [item.id, item]),
    );
    const mara = feed.items.find((item) => item.link?.id === 'opp-salt-road-mara')!;
    expect(mara.facts).toContain(
      `Closes ${formatDate(listings.get('opp-salt-road-mara')!.deadline!)}`,
    );
    for (const item of feed.items) {
      const closes = item.facts.find((fact) => fact.startsWith('Closes '));
      const listing = item.link ? listings.get(item.link.id) : undefined;
      if (closes && listing?.deadline)
        expect(closes).toBe(`Closes ${formatDate(listing.deadline)}`);
    }
    const clinic = feed.items.find((item) => item.link?.id === 'evt-pitch-clinic')!;
    const detail = (
      await app.inject({ method: 'GET', url: '/v1/opportunities/evt-pitch-clinic' })
    ).json() as OpportunityDetail;
    expect(detail.dates.startsWith(clinic.facts.at(-1)!)).toBe(true);
  });

  it('every listing belongs to a known organization, or to the agency', () => {
    const orgs = new Set([...DEMO_ORGANIZATIONS.map((o) => o.id), 'org-ravizee']);
    for (const listing of DEMO_OPPORTUNITIES) expect(orgs.has(listing.organization.id)).toBe(true);
  });

  it('Discover counts open listings from the listings themselves', async () => {
    app = await createTestApp();
    const body = (
      await app.inject({ method: 'GET', url: '/v1/discover?type=organizations&limit=50' })
    ).json() as DiscoverResponse;
    for (const item of body.items) {
      if (item.type !== 'organization') throw new Error('expected organizations');
      expect(item.openOpportunities).toBe(
        OPEN.filter((listing) => listing.organization.id === item.id).length,
      );
    }
    expect(openOpportunityCount('org-harbor-lane')).toBe(4);
    expect(openOpportunityCount('org-bluecoat')).toBe(0);
  });
});
