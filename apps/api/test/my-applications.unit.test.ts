// Slice 17: one fictional member's applications, as that member sees them.
import {
  errorResponseSchema,
  myApplicationDetailSchema,
  myApplicationStatuses,
  myApplicationsSchema,
  opportunityDetailSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const get = (url: string) => app.inject({ method: 'GET', url });

describe('GET /v1/applications/sample', () => {
  it('lists the sample member’s applications, most recently updated first', async () => {
    app = await createTestApp();
    const response = await get('/v1/applications/sample');
    expect(response.statusCode).toBe(200);
    const body = myApplicationsSchema.parse(response.json());
    expect(body.demo).toBe(true);
    expect(body.viewer.profileId).toBe('mem-lena');
    expect(body.items).toHaveLength(5);
    const updated = body.items.map((item) => item.updatedAt);
    expect(updated).toEqual([...updated].sort().reverse());
    expect(new Set(body.items.map((item) => item.status))).toEqual(new Set(myApplicationStatuses));
    expect(new Set(body.items.map((item) => item.reference)).size).toBe(5);
    expect(body.items.every((item) => item.synthetic)).toBe(true);
  });

  it('every application points at a listing that exists, with matching details', async () => {
    app = await createTestApp();
    const { items } = myApplicationsSchema.parse((await get('/v1/applications/sample')).json());
    for (const item of items) {
      const listing = opportunityDetailSchema.parse(
        (await get(`/v1/opportunities/${item.listing.id}`)).json(),
      );
      expect(item.listing.title).toBe(listing.title);
      expect(item.listing.organizationName).toBe(listing.organization.name);
    }
  });

  it('is a 404 when demonstration content is off', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    const response = await get('/v1/applications/sample');
    expect(response.statusCode).toBe(404);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
    expect((await get('/v1/applications/sample/app-shorts-prize')).statusCode).toBe(404);
  });
});

describe('GET /v1/applications/sample/:id', () => {
  it('gives the receipt, what was sent, the terms and a timeline in order', async () => {
    app = await createTestApp();
    const response = await get('/v1/applications/sample/app-regional-stories');
    expect(response.statusCode).toBe(200);
    const detail = myApplicationDetailSchema.parse(response.json());
    expect(detail.application.reference).toBe('RN-7K2M-4410');
    expect(detail.application.status).toBe('shortlisted');
    expect(detail.materials.length).toBeGreaterThan(0);
    expect(detail.rightsNotice.length).toBeGreaterThan(20);
    const times = detail.timeline.map((event) => event.at);
    expect(times).toEqual([...times].sort());
    expect(detail.timeline.map((event) => event.title)).toEqual([
      'You sent your application',
      `${detail.application.listing.organizationName} opened it`,
      'You were shortlisted',
    ]);
    expect(detail.application.sentAt).toBe(times[0]);
    expect(detail.application.updatedAt).toBe(times.at(-1));
  });

  it('shows the member nothing from the reviewing team’s side', async () => {
    app = await createTestApp();
    const { items } = myApplicationsSchema.parse((await get('/v1/applications/sample')).json());
    for (const item of items) {
      const raw = (await get(`/v1/applications/sample/${item.id}`)).body;
      expect(raw).not.toMatch(/teamNotes|"stage"|Not progressing|To review|seat/);
    }
  });

  it('a withdrawn application says the organization can no longer open it', async () => {
    app = await createTestApp();
    const detail = myApplicationDetailSchema.parse(
      (await get('/v1/applications/sample/app-harbor-voices')).json(),
    );
    expect(detail.application.status).toBe('withdrawn');
    expect(detail.timeline.at(-1)).toMatchObject({ title: 'You withdrew your application' });
    expect(detail.timeline.at(-1)!.detail).toMatch(/can no longer open what you sent/);
  });

  it('is a 404 for an unknown application, and there is no route that sends or withdraws', async () => {
    app = await createTestApp();
    expect((await get('/v1/applications/sample/app-nope')).statusCode).toBe(404);
    for (const [method, url] of [
      ['POST', '/v1/applications'],
      ['POST', '/v1/opportunities/opp-foundry-mentor/applications'],
      ['POST', '/v1/applications/sample/app-shorts-prize/withdrawal'],
      ['DELETE', '/v1/applications/sample/app-shorts-prize'],
    ] as const) {
      expect((await app.inject({ method, url, payload: {} })).statusCode).toBe(404);
    }
  });
});
