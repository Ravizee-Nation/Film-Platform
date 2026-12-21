// Partner workspace sample (slice 8).
import {
  errorResponseSchema,
  membershipsResponseSchema,
  seatCan,
  seatRolePermissions,
  seatRoles,
  workspaceSchema,
  type Workspace,
  type WorkspaceMemberships,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createDemoVerificationCases } from '../src/demo/admin';
import { DEMO_ORGANIZATIONS } from '../src/demo/directory';
import { DEMO_OPPORTUNITIES } from '../src/demo/opportunities';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const roles = seatRoles.map((role) => role.key);
const get = (url: string, headers?: Record<string, string>) =>
  app.inject({ method: 'GET', url, headers });
async function workspace(organizationId: string, as?: string) {
  const response = await get(`/v1/workspace/sample/${organizationId}${as ? `?as=${as}` : ''}`);
  expect(response.statusCode).toBe(200);
  const body = response.json() as Workspace;
  expect(workspaceSchema.parse(body)).toEqual(body);
  return body;
}

describe('GET /v1/workspace/sample', () => {
  it('lists the organizations the fictional person holds a seat in, with a different seat in each', async () => {
    app = await createTestApp();
    const response = await get('/v1/workspace/sample');
    expect(response.statusCode).toBe(200);
    const body = response.json() as WorkspaceMemberships;
    expect(membershipsResponseSchema.parse(body)).toEqual(body);
    expect(body.memberships.map((m) => [m.organization.id, m.seat])).toEqual([
      ['org-harbor-lane', 'admin'],
      ['org-asante-films', 'reviewer'],
    ]);
    for (const { organization } of body.memberships) {
      const listed = DEMO_ORGANIZATIONS.find((candidate) => candidate.id === organization.id)!;
      expect(organization).toMatchObject({ name: listed.name, verified: listed.verified });
    }
  });
});

describe('GET /v1/workspace/sample/:organizationId', () => {
  it('defaults to the seat the person really holds in that organization', async () => {
    app = await createTestApp();
    expect(await workspace('org-harbor-lane')).toMatchObject({ seat: 'admin', viewingAs: 'admin' });
    expect(await workspace('org-asante-films')).toMatchObject({
      seat: 'reviewer',
      viewingAs: 'reviewer',
    });
  });

  it.each(roles)('as %s: sends exactly what that seat may see, and nothing else', async (role) => {
    app = await createTestApp();
    const body = await workspace('org-harbor-lane', role);
    expect(body.viewingAs).toBe(role);
    expect(body.permissions).toEqual([...seatRolePermissions[role]]);
    expect(body.team === null).toBe(!seatCan(role, 'team.read'));
    expect(body.verification === null).toBe(!seatCan(role, 'verification.read'));
    for (const listing of body.listings) {
      expect(listing.applicants === null).toBe(!seatCan(role, 'applicants.read'));
    }
    // Nothing about the team leaks through another field.
    if (!seatCan(role, 'team.read')) {
      expect(JSON.stringify(body)).not.toContain('Ruth Adeyemi');
      expect(JSON.stringify(body)).not.toContain('seatLimit');
    }
  });

  it('a seat in one organization shows nothing of the other', async () => {
    app = await createTestApp();
    const asante = JSON.stringify(await workspace('org-asante-films', 'owner'));
    expect(asante).not.toContain('Harbor Lane');
    expect(asante).not.toContain('Ruth Adeyemi');
    const harbor = JSON.stringify(await workspace('org-harbor-lane', 'owner'));
    expect(harbor).not.toContain('Asante');
  });

  it('published and closed listings are the ones Opportunities shows', async () => {
    app = await createTestApp();
    const body = await workspace('org-harbor-lane');
    const publicIds = DEMO_OPPORTUNITIES.filter(
      (listing) => listing.organization.id === 'org-harbor-lane',
    ).map((listing) => listing.id);
    const linked = body.listings.filter((listing) => listing.opportunityId !== null);
    expect(linked.map((listing) => listing.opportunityId).sort()).toEqual([...publicIds].sort());
    expect(linked.every((l) => l.state === 'published' || l.state === 'closed')).toBe(true);
    expect(linked.some((listing) => listing.state === 'closed')).toBe(true);
    const unpublished = body.listings.filter((listing) => listing.opportunityId === null);
    expect(unpublished.map((listing) => listing.state).sort()).toEqual(['draft', 'in_review']);
    for (const listing of body.listings) {
      const applicants = listing.applicants!;
      expect(applicants.unreviewed + applicants.shortlisted).toBeLessThanOrEqual(applicants.total);
      if (listing.opportunityId === null) expect(applicants.total).toBe(0);
    }
  });

  it('agrees with the directory and the agency queue about verification', async () => {
    app = await createTestApp();
    const harbor = await workspace('org-harbor-lane', 'owner');
    expect(harbor.organization.verified).toBe(true);
    expect(harbor.verification).toMatchObject({ state: 'verified' });
    expect(harbor.verification!.requirements.every((item) => item.provided)).toBe(true);

    const asante = await workspace('org-asante-films', 'owner');
    expect(asante.organization.verified).toBe(false);
    expect(asante.verification).toMatchObject({ state: 'pending' });
    expect(asante.verification!.decidedAt).toBeUndefined();
    const queued = createDemoVerificationCases(new Date()).find(
      (c) => c.organization.id === 'org-asante-films',
    );
    expect(queued?.status).toBe('pending');
  });

  it('the team never exceeds its seats, and marks the viewer once', async () => {
    app = await createTestApp();
    for (const id of ['org-harbor-lane', 'org-asante-films']) {
      const { team, viewer, seat } = await workspace(id, 'owner');
      expect(team!.seats.length).toBeLessThanOrEqual(team!.seatLimit);
      expect(team!.seats.filter((s) => s.role === 'owner')).toHaveLength(1);
      const you = team!.seats.filter((s) => s.you);
      expect(you).toHaveLength(1);
      expect(you[0]).toMatchObject({ name: viewer.name, role: seat });
    }
  });

  it('gives the same 404 for an organization with no seat as for one that does not exist', async () => {
    app = await createTestApp();
    const noSeat = await get('/v1/workspace/sample/org-northlight');
    const unknown = await get('/v1/workspace/sample/org-does-not-exist');
    expect(noSeat.statusCode).toBe(404);
    expect(unknown.statusCode).toBe(404);
    const strip = (body: { error: { requestId: string } }) => ({
      ...body,
      error: { ...body.error, requestId: '' },
    });
    expect(strip(noSeat.json())).toEqual(strip(unknown.json()));
  });

  it('refuses a seat that does not exist, including staff roles', async () => {
    app = await createTestApp();
    for (const as of ['superuser', 'agency_owner', 'administrator']) {
      const response = await get(`/v1/workspace/sample/org-harbor-lane?as=${as}`);
      expect(response.statusCode).toBe(400);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
    }
  });

  it('ignores any identity claimed in headers', async () => {
    app = await createTestApp();
    const plain = await get('/v1/workspace/sample/org-asante-films');
    const claimed = await get('/v1/workspace/sample/org-asante-films', {
      cookie: 'session=anything',
      'x-staff-role': 'agency_owner',
      'x-seat-role': 'owner',
    });
    expect((claimed.json() as Workspace).viewingAs).toBe('reviewer');
    expect((claimed.json() as Workspace).team).toBeNull();
    expect((plain.json() as Workspace).team).toBeNull();
  });
});

describe('when demonstration content is off', () => {
  it.each(['/v1/workspace/sample', '/v1/workspace/sample/org-harbor-lane'])(
    '%s does not exist',
    async (url) => {
      app = await createTestApp({
        env: { APP_ENV: 'staging', DEMO_CONTENT: 'off', ADMIN_PREVIEW: 'off' },
      });
      const response = await get(url);
      expect(response.statusCode).toBe(404);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
    },
  );
});

describe('write methods', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
    'there is no %s route: nothing can be published, invited or changed',
    async (method) => {
      app = await createTestApp();
      for (const url of ['/v1/workspace/sample', '/v1/workspace/sample/org-harbor-lane']) {
        const response = await app.inject({ method, url, payload: { title: 'x' } });
        expect(response.statusCode).toBe(404);
      }
    },
  );
});
