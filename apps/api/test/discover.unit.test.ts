// Discover and public profiles (slice 2).
import {
  discoverResponseSchema,
  disciplineGroupOf,
  disciplineGroups,
  errorResponseSchema,
  personProfileSchema,
  type DiscoverResponse,
  type PersonProfile,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_ORGANIZATIONS, DEMO_PEOPLE, DEMO_PROJECTS } from '../src/demo/directory';
import { DEMO_FEED } from '../src/demo/feed';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

async function discover(query = '', options?: Parameters<typeof createTestApp>[0]) {
  app = await createTestApp(options);
  const response = await app.inject({ method: 'GET', url: `/v1/discover${query}` });
  return { response, body: response.json() as DiscoverResponse };
}
const names = (body: DiscoverResponse) =>
  body.items.map((item) => ('name' in item ? item.name : item.title));

describe('GET /v1/discover', () => {
  it('defaults to people, matches the contract, and reports totals and locations', async () => {
    const { response, body } = await discover();
    expect(response.statusCode).toBe(200);
    expect(discoverResponseSchema.parse(body)).toEqual(body);
    expect(body.items).toHaveLength(12);
    expect(body.total).toBe(DEMO_PEOPLE.length);
    expect(body.items.every((item) => item.type === 'person' && item.synthetic)).toBe(true);
    expect(body.locations).toEqual([...body.locations].sort());
    expect(body.demo).toBe(true);
  });

  it('summaries never carry profile-only fields', async () => {
    const { body } = await discover('?limit=50');
    for (const item of body.items) {
      expect(item).not.toHaveProperty('about');
      expect(item).not.toHaveProperty('credits');
      expect(item).not.toHaveProperty('portfolio');
    }
  });

  it.each(disciplineGroups.map((group) => group.key))(
    'group "%s" returns only people working in it',
    async (group) => {
      const { body } = await discover(`?group=${group}&limit=50`);
      expect(body.items.length).toBeGreaterThan(0);
      for (const item of body.items) {
        expect(item.type).toBe('person');
        if (item.type === 'person')
          expect(item.disciplines.some((key) => disciplineGroupOf(key) === group)).toBe(true);
      }
    },
  );

  it('finds a person by any of their disciplines, not only the primary one', async () => {
    const { body } = await discover('?q=voice%20artist');
    expect(names(body)).toContain('Amara Okafor');
  });

  it('text search is case- and accent-insensitive and needs every word', async () => {
    expect(names((await discover('?q=TOMAS')).body)).toEqual(['Tomás Barros']);
    await app.close();
    expect(names((await discover('?q=anamorphic%20cardiff')).body)).toEqual(['Tomás Barros']);
    await app.close();
    expect((await discover('?q=anamorphic%20glasgow')).body).toMatchObject({ items: [], total: 0 });
  });

  it('combines location, availability and group', async () => {
    const { body } = await discover('?location=leeds&available=true&group=music');
    expect(names(body).sort()).toEqual(['Diego Ruiz', 'Elif Kaya']);
    expect(
      body.items.every((item) => item.type === 'person' && item.availability === 'available'),
    ).toBe(true);
  });

  it('searches projects and organizations by type', async () => {
    const projects = await discover('?type=projects&q=ferry');
    expect(names(projects.body)).toEqual(['The Crossing']);
    expect(projects.body.total).toBe(1);
    await app.close();
    const organizations = await discover('?type=organizations&location=Glasgow');
    expect(names(organizations.body).sort()).toEqual(['Bluecoat Talent', 'Story Foundry Lab']);
  });

  it('pages through all people exactly once', async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const { body } = await discover(`?limit=5${cursor ? `&cursor=${cursor}` : ''}`);
      seen.push(...body.items.map((item) => item.id));
      cursor = body.nextCursor;
      await app.close();
    } while (cursor);
    expect(new Set(seen).size).toBe(DEMO_PEOPLE.length);
    expect(seen).toHaveLength(DEMO_PEOPLE.length);
  });

  it('rejects invalid input with the standard error', async () => {
    for (const query of [
      '?type=pets',
      '?group=sports',
      '?limit=0',
      '?cursor=bm9wZQ',
      `?q=${'x'.repeat(81)}`,
    ]) {
      const { response } = await discover(query);
      expect(response.statusCode, query).toBe(400);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
      await app.close();
    }
  });

  it('serves nothing when demo content is off', async () => {
    const { body } = await discover('', { env: { DEMO_CONTENT: 'off' } });
    expect(body).toEqual({ items: [], total: 0, locations: [], demo: false });
  });
});

describe('GET /v1/people/:id', () => {
  it('returns the public profile with credits, public portfolio and a restricted count', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/v1/people/mem-amara' });
    expect(response.statusCode).toBe(200);
    const profile = personProfileSchema.parse(response.json()) as PersonProfile;
    expect(profile).toMatchObject({
      name: 'Amara Okafor',
      primaryDiscipline: 'actor',
      restrictedPortfolioCount: 2,
    });
    expect(profile.disciplines).toEqual(['actor', 'voice_artist']);
    expect(profile.portfolioCount).toBe(
      profile.portfolio.length + profile.restrictedPortfolioCount,
    );
  });

  it('unknown profiles, and every profile when demo content is off, are a standard 404', async () => {
    app = await createTestApp();
    const missing = await app.inject({ method: 'GET', url: '/v1/people/mem-nobody' });
    expect(missing.statusCode).toBe(404);
    expect(errorResponseSchema.parse(missing.json()).error.code).toBe('NOT_FOUND');
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await app.inject({ method: 'GET', url: '/v1/people/mem-amara' })).statusCode).toBe(404);
  });
});

describe('demo directory dataset', () => {
  it('has unique ids; the primary discipline is always among the disciplines', () => {
    const ids = [...DEMO_PEOPLE, ...DEMO_PROJECTS, ...DEMO_ORGANIZATIONS].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const person of DEMO_PEOPLE)
      expect(person.disciplines).toContain(person.primaryDiscipline);
  });

  it('covers every discipline group and has members with several disciplines', () => {
    for (const group of disciplineGroups) {
      expect(
        DEMO_PEOPLE.some((person) => disciplineGroupOf(person.primaryDiscipline) === group.key),
      ).toBe(true);
    }
    expect(
      DEMO_PEOPLE.filter((person) => person.disciplines.length > 1).length,
    ).toBeGreaterThanOrEqual(8);
  });

  it('describes every portfolio item, and holds no contact details or links', () => {
    for (const person of DEMO_PEOPLE) {
      for (const item of person.portfolio) expect(item.alt.length).toBeGreaterThan(10);
      expect(JSON.stringify(person)).not.toMatch(/@|https?:\/\/|\+?\d{7,}/);
    }
  });

  it('feed authors who are members or organizations exist in the directory', () => {
    const known = new Set([...DEMO_PEOPLE, ...DEMO_ORGANIZATIONS].map((item) => item.id));
    for (const item of DEMO_FEED)
      if (item.author.type !== 'agency')
        expect(known.has(item.author.id), item.author.id).toBe(true);
  });
});
