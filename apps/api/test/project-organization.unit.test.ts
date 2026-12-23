// Slice 18: public project and organization pages.
import {
  discoverResponseSchema,
  errorResponseSchema,
  opportunityDetailSchema,
  opportunityListSchema,
  organizationDetailSchema,
  projectDetailSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_PROJECTS, DEMO_PROJECT_EXTRAS } from '../src/demo/directory';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());
const get = (url: string) => app.inject({ method: 'GET', url });

describe('GET /v1/projects/:id', () => {
  it('every project in Discover has a page that agrees with its card', async () => {
    app = await createTestApp();
    const page = discoverResponseSchema.parse(
      (await get('/v1/discover?type=projects&limit=50')).json(),
    );
    expect(page.items).toHaveLength(DEMO_PROJECTS.length);
    for (const item of page.items) {
      if (item.type !== 'project') throw new Error('expected a project');
      const response = await get(`/v1/projects/${item.id}`);
      expect(response.statusCode).toBe(200);
      const detail = projectDetailSchema.parse(response.json());
      expect(detail.title).toBe(item.title);
      expect(detail.owner.name).toBe(item.ownerName);
      expect(detail.synthetic).toBe(true);
    }
  });

  it('names materials and how they are shared, and never includes a file or link', async () => {
    app = await createTestApp();
    const response = await get('/v1/projects/proj-salt-road');
    const detail = projectDetailSchema.parse(response.json());
    expect(detail.materials).toEqual([
      { label: 'One-page synopsis', access: 'public' },
      { label: 'Shooting script', access: 'on_request' },
      { label: 'Casting breakdown', access: 'on_request' },
    ]);
    expect(response.body).not.toMatch(/https?:\/\/|"url"|"file"/);
  });

  it('links its owner, its team and its open listings to pages that exist', async () => {
    app = await createTestApp();
    for (const id of Object.keys(DEMO_PROJECT_EXTRAS)) {
      const detail = projectDetailSchema.parse((await get(`/v1/projects/${id}`)).json());
      if (detail.owner.id) {
        const path = detail.owner.type === 'person' ? 'people' : 'organizations';
        expect((await get(`/v1/${path}/${detail.owner.id}`)).statusCode).toBe(200);
      }
      for (const member of detail.team) {
        if (member.profileId) {
          expect((await get(`/v1/people/${member.profileId}`)).statusCode).toBe(200);
        }
      }
      for (const listing of detail.listings) {
        const found = opportunityDetailSchema.parse(
          (await get(`/v1/opportunities/${listing.id}`)).json(),
        );
        expect(found.title).toBe(listing.title);
        expect(found.status).not.toBe('closed');
      }
    }
  });

  it('is a 404 for an unknown project, and for every project when demo content is off', async () => {
    app = await createTestApp();
    const missing = await get('/v1/projects/proj-nope');
    expect(missing.statusCode).toBe(404);
    expect(errorResponseSchema.parse(missing.json()).error.code).toBe('NOT_FOUND');
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get('/v1/projects/proj-salt-road')).statusCode).toBe(404);
    expect((await get('/v1/organizations/org-northlight')).statusCode).toBe(404);
  });
});

describe('GET /v1/organizations/:id', () => {
  it('every organization in Discover has a page whose open count matches its listings', async () => {
    app = await createTestApp();
    const page = discoverResponseSchema.parse(
      (await get('/v1/discover?type=organizations&limit=50')).json(),
    );
    expect(page.items.length).toBeGreaterThan(0);
    for (const item of page.items) {
      if (item.type !== 'organization') throw new Error('expected an organization');
      const detail = organizationDetailSchema.parse(
        (await get(`/v1/organizations/${item.id}`)).json(),
      );
      expect(detail.name).toBe(item.name);
      expect(detail.verified).toBe(item.verified);
      expect(detail.openOpportunities).toBe(item.openOpportunities);
      expect(detail.listings).toHaveLength(item.openOpportunities);
    }
  });

  it('lists open listings soonest-closing first, and its own projects', async () => {
    app = await createTestApp();
    const detail = organizationDetailSchema.parse(
      (await get('/v1/organizations/org-northlight')).json(),
    );
    const deadlines = detail.listings.map((listing) => listing.deadline ?? '9999');
    expect(deadlines).toEqual([...deadlines].sort());
    expect(detail.projects.map((project) => project.id).sort()).toEqual([
      'proj-paper-lanterns',
      'proj-salt-road',
    ]);
    for (const listing of detail.listings) {
      expect((await get(`/v1/opportunities/${listing.id}`)).statusCode).toBe(200);
    }
  });

  it('shows nothing about seats, team members or verification documents', async () => {
    app = await createTestApp();
    const raw = (await get('/v1/organizations/org-harbor-lane')).body;
    expect(raw).not.toMatch(/seat|member|document|email|registration/i);
  });

  it('every listing is published by an organization that has a page', async () => {
    app = await createTestApp();
    const { items } = opportunityListSchema.parse((await get('/v1/opportunities?limit=50')).json());
    const ids = [...new Set(items.map((item) => item.organization.id))];
    expect(ids).toContain('org-ravizee');
    for (const id of ids) {
      expect((await get(`/v1/organizations/${id}`)).statusCode).toBe(200);
    }
  });

  it('the platform operator has a page, is not marked fictional, and is not in Discover', async () => {
    app = await createTestApp();
    const detail = organizationDetailSchema.parse(
      (await get('/v1/organizations/org-ravizee')).json(),
    );
    expect(detail).toMatchObject({
      name: 'Ravizee Nation Agency',
      synthetic: false,
      verified: true,
    });
    const page = discoverResponseSchema.parse(
      (await get('/v1/discover?type=organizations&limit=50')).json(),
    );
    expect(page.items.map((item) => item.id)).not.toContain('org-ravizee');
  });

  it('is a 404 for an unknown organization', async () => {
    app = await createTestApp();
    expect((await get('/v1/organizations/org-nope')).statusCode).toBe(404);
  });
});
