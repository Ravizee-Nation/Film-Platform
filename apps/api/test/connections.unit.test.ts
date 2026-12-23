// Slice 26: connections and followers (sample only).
import { connectionsOverviewSchema } from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());
const URL = '/v1/connections/sample';

describe('sample connections', () => {
  it('lists connections, requests and follows; every person opens a sample profile', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: URL });
    expect(response.statusCode).toBe(200);
    const overview = connectionsOverviewSchema.parse(response.json());
    expect(overview.connections).toHaveLength(3);
    expect(overview.incoming.map((r) => r.id)).toEqual(['mem-tomas', 'mem-jordan']);
    const people = [
      ...overview.connections,
      ...overview.incoming,
      ...overview.outgoing,
      ...overview.following.filter((f) => f.kind === 'person'),
    ];
    for (const person of people) {
      const profile = await app.inject({ method: 'GET', url: `/v1/people/${person.id}` });
      expect(profile.statusCode, person.id).toBe(200);
    }
    for (const followed of overview.following.filter((f) => f.kind === 'organization')) {
      const page = await app.inject({ method: 'GET', url: `/v1/organizations/${followed.id}` });
      expect(page.statusCode, followed.id).toBe(200);
    }
    // The member is never their own connection.
    expect(people.map((p) => p.id)).not.toContain(overview.viewer.profileId);
  });

  it('gives followers as a count only, and no contact details', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: URL });
    expect(response.json().followerCount).toBe(38);
    expect(response.json()).not.toHaveProperty('followers');
    expect(response.body).not.toMatch(/@example\.test|"email"|"phone"/);
  });

  it('cannot be written to, and is a 404 when demonstration content is off', async () => {
    app = await createTestApp();
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      expect([404, 405]).toContain(
        (await app.inject({ method, url: URL, payload: {} })).statusCode,
      );
    }
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await app.inject({ method: 'GET', url: URL })).statusCode).toBe(404);
  });
});
