// Slice 19: who can open a member's work, and who has asked to.
import {
  activeShares,
  isOpenApplication,
  myApplicationDetailSchema,
  myApplicationsSchema,
  studioDraftSchema,
  studioSharingSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());
const get = (url: string) => app.inject({ method: 'GET', url });

describe('GET /v1/studio/sample/sharing', () => {
  it('lists shares newest first, each naming items and never including the work', async () => {
    app = await createTestApp();
    const response = await get('/v1/studio/sample/sharing');
    expect(response.statusCode).toBe(200);
    const sharing = studioSharingSchema.parse(response.json());
    expect(sharing.demo).toBe(true);
    expect(sharing.viewer.name).toBe('Lena Park');
    const granted = sharing.shares.map((share) => share.grantedAt);
    expect(granted).toEqual([...granted].sort().reverse());
    expect(response.body).not.toMatch(/https?:\/\/|"url"|"file"|"content"/);
  });

  it('agrees with the applications tracker: open applications share, finished ones have ended', async () => {
    app = await createTestApp();
    const sharing = studioSharingSchema.parse((await get('/v1/studio/sample/sharing')).json());
    const { items } = myApplicationsSchema.parse((await get('/v1/applications/sample')).json());
    for (const application of items) {
      const detail = myApplicationDetailSchema.parse(
        (await get(`/v1/applications/sample/${application.id}`)).json(),
      );
      const original = detail.materials.filter((m) => m.originalWork).map((m) => m.label);
      const share = sharing.shares.find((candidate) => candidate.applicationId === application.id);
      if (original.length === 0) {
        expect(share).toBeUndefined();
        continue;
      }
      expect(share).toMatchObject({
        items: original,
        reason: 'application',
        context: application.listing.title,
        status: isOpenApplication(application.status) ? 'active' : 'ended',
      });
      expect(share!.recipient.name).toBe(application.listing.organizationName);
      if (share!.status === 'ended') expect(share!.endedReason).toBeTruthy();
    }
    expect(activeShares(sharing.shares).length).toBeGreaterThan(0);
    expect(sharing.shares.some((share) => share.status === 'ended')).toBe(true);
  });

  it('an approved request is an active share; pending and declined ones are not', async () => {
    app = await createTestApp();
    const sharing = studioSharingSchema.parse((await get('/v1/studio/sample/sharing')).json());
    expect(sharing.requests.map((request) => request.status).sort()).toEqual([
      'approved',
      'declined',
      'pending',
    ]);
    for (const request of sharing.requests) {
      const share = sharing.shares.find((candidate) => candidate.id === `share-${request.id}`);
      if (request.status === 'approved') {
        expect(share).toMatchObject({ status: 'active', reason: 'access_request' });
        expect(share!.items).toEqual([request.work.title]);
      } else {
        expect(share).toBeUndefined();
      }
    }
  });

  it('every request is for a work the sample studio offers on request', async () => {
    app = await createTestApp();
    const sharing = studioSharingSchema.parse((await get('/v1/studio/sample/sharing')).json());
    const studio = studioDraftSchema.parse((await get('/v1/studio/sample')).json());
    for (const request of sharing.requests) {
      const work = studio.works.find((candidate) => candidate.title === request.work.title);
      expect(work?.visibility).toBe('on_request');
    }
  });

  it('every recipient and requester with a page resolves', async () => {
    app = await createTestApp();
    const sharing = studioSharingSchema.parse((await get('/v1/studio/sample/sharing')).json());
    const parties = [
      ...sharing.shares.map((share) => share.recipient),
      ...sharing.requests.map((request) => request.requester),
    ];
    for (const party of parties) {
      if (!party.id) continue;
      const path = party.kind === 'person' ? 'people' : 'organizations';
      expect((await get(`/v1/${path}/${party.id}`)).statusCode).toBe(200);
    }
  });

  it('is a 404 when demonstration content is off, and nothing can be written', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get('/v1/studio/sample/sharing')).statusCode).toBe(404);
    await app.close();
    app = await createTestApp();
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      const response = await app.inject({ method, url: '/v1/studio/sample/sharing', payload: {} });
      expect([404, 405]).toContain(response.statusCode);
    }
  });
});
