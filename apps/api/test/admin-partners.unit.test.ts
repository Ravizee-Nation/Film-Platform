// Slice 14: partner seat oversight and rights complaints. Staff-only, reasoned, audited.
import {
  adminOverviewSchema,
  errorResponseSchema,
  partnerOrganizationDetailSchema,
  partnerOrganizationListSchema,
  rightsComplaintListSchema,
  rightsComplaintSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryAuditStore } from '../src/admin/audit';
import { PREVIEW_ROLE_HEADER } from '../src/admin/preview';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const as = (role: string) => ({ [PREVIEW_ROLE_HEADER]: role });
const REASON = 'Left the company; confirmed by the owner.';
const get = (url: string, role = 'verification_officer') =>
  app.inject({ method: 'GET', url, headers: as(role) });
const removeSeat = (org: string, payload: object, role = 'verification_officer') =>
  app.inject({
    method: 'POST',
    url: `/admin/v1/partner-organizations/${org}/seat-removal`,
    headers: as(role),
    payload,
  });
const decide = (id: string, payload: object, role = 'moderator') =>
  app.inject({
    method: 'POST',
    url: `/admin/v1/rights-complaints/${id}/decision`,
    headers: as(role),
    payload,
  });
const failing = () => ({
  ...createMemoryAuditStore(),
  append: async () => Promise.reject(new Error('database down')),
});

describe('partner seats', () => {
  it('lists organizations with seats in use, and no plan or price', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/partner-organizations');
    const list = partnerOrganizationListSchema.parse(response.json());
    expect(list.demo).toBe(true);
    expect(list.items.map((item) => [item.id, item.seatsUsed, item.seatLimit])).toEqual([
      ['org-harbor-lane', 5, 5],
      ['org-asante-films', 2, 3],
      ['org-northlight', 6, 8],
      ['org-bluecoat', 3, 3],
    ]);
    expect(response.body).not.toMatch(/"seats"|"plan"|"price"|"invoice"|"email"/);
  });

  it('shows who holds each seat in one organization', async () => {
    app = await createTestApp();
    const detail = partnerOrganizationDetailSchema.parse(
      (await get('/admin/v1/partner-organizations/org-harbor-lane')).json(),
    );
    expect(detail.seats.map((seat) => [seat.name, seat.role, seat.status])).toEqual([
      ['Ruth Adeyemi', 'owner', 'active'],
      ['Maya Collins', 'admin', 'active'],
      ['Ben Foster', 'recruiter', 'active'],
      ['Isha Patel', 'reviewer', 'active'],
      ['Invitation sent', 'recruiter', 'invited'],
    ]);
    expect((await get('/admin/v1/partner-organizations/org-nope')).statusCode).toBe(404);
  });

  it('removes a seat with a reason, frees it, and audits the removal first', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const response = await removeSeat('org-harbor-lane', { seatId: 'seat-ben', reason: REASON });
    expect(response.statusCode).toBe(200);
    const detail = partnerOrganizationDetailSchema.parse(response.json());
    expect(detail.seatsUsed).toBe(4);
    expect(detail.seats.find((seat) => seat.id === 'seat-ben')).toMatchObject({
      status: 'removed',
      removedBy: 'Theo Lindqvist (preview)',
    });
    expect(audit.records).toHaveLength(1);
    expect(audit.records[0]).toMatchObject({
      action: 'seat.remove',
      outcome: 'allowed',
      reason: REASON,
      target: { type: 'organization', id: 'org-harbor-lane', label: 'Harbor Lane Casting' },
      details: { seat: 'seat-ben', holder: 'Ben Foster', role: 'Recruiter' },
    });
    const list = partnerOrganizationListSchema.parse(
      (await get('/admin/v1/partner-organizations')).json(),
    );
    expect(list.items[0]!.seatsUsed).toBe(4);
  });

  it('never removes the only owner seat, and records nothing', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const response = await removeSeat('org-harbor-lane', { seatId: 'seat-ruth', reason: REASON });
    expect(response.statusCode).toBe(409);
    const error = errorResponseSchema.parse(response.json()).error;
    expect(error.message).toMatch(/only owner seat/);
    expect(error.details).toEqual({ status: 'only_owner' });
    expect(audit.records).toHaveLength(0);
  });

  it('removes one of two owners, then refuses the last', async () => {
    app = await createTestApp();
    expect(
      (await removeSeat('org-northlight', { seatId: 'seat-elena', reason: REASON })).statusCode,
    ).toBe(200);
    expect(
      (await removeSeat('org-northlight', { seatId: 'seat-tom', reason: REASON })).statusCode,
    ).toBe(409);
  });

  it('refuses a second removal, an unknown seat, another organization’s seat and a missing reason', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    await removeSeat('org-harbor-lane', { seatId: 'seat-ben', reason: REASON });
    const again = await removeSeat('org-harbor-lane', { seatId: 'seat-ben', reason: REASON });
    expect(again.statusCode).toBe(409);
    expect(errorResponseSchema.parse(again.json()).error.details).toEqual({ status: 'removed' });
    expect(
      (await removeSeat('org-harbor-lane', { seatId: 'seat-zz', reason: REASON })).statusCode,
    ).toBe(404);
    expect(
      (await removeSeat('org-harbor-lane', { seatId: 'seat-kofi', reason: REASON })).statusCode,
    ).toBe(404);
    expect(
      (await removeSeat('org-harbor-lane', { seatId: 'seat-isha', reason: 'gone' })).statusCode,
    ).toBe(400);
    expect((await removeSeat('org-harbor-lane', { seatId: 'seat-isha' })).statusCode).toBe(400);
    expect(audit.records).toHaveLength(1);
  });

  it('removes nothing when the audit record cannot be written', async () => {
    app = await createTestApp({ audit: failing() });
    const response = await removeSeat('org-harbor-lane', { seatId: 'seat-ben', reason: REASON });
    expect(response.statusCode).toBe(503);
    const detail = partnerOrganizationDetailSchema.parse(
      (await get('/admin/v1/partner-organizations/org-harbor-lane')).json(),
    );
    expect(detail.seatsUsed).toBe(5);
    expect(detail.seats.find((seat) => seat.id === 'seat-ben')!.status).toBe('active');
  });

  it('offers no way to grant a seat or change a role', async () => {
    app = await createTestApp();
    for (const [method, url] of [
      ['POST', '/admin/v1/partner-organizations/org-harbor-lane/seats'],
      ['PATCH', '/admin/v1/partner-organizations/org-harbor-lane/seats/seat-ben'],
      ['PUT', '/admin/v1/partner-organizations/org-harbor-lane'],
    ] as const) {
      const response = await app.inject({ method, url, headers: as('owner'), payload: {} });
      expect(response.statusCode).toBe(404);
    }
  });

  it('moderators and support agents are refused, and the attempt is audited', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    expect((await get('/admin/v1/partner-organizations', 'moderator')).statusCode).toBe(403);
    expect(
      (await removeSeat('org-harbor-lane', { seatId: 'seat-ben', reason: REASON }, 'support_agent'))
        .statusCode,
    ).toBe(403);
    expect(audit.records.map((record) => record.action)).toEqual([
      'access.denied',
      'access.denied',
    ]);
  });
});

describe('rights complaints', () => {
  it('lists complaints longest-waiting first, without contact details', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/rights-complaints', 'moderator');
    const list = rightsComplaintListSchema.parse(response.json());
    expect(list.targetHours).toBe(72);
    expect(list.items.map((item) => item.id)).toEqual([
      'rc-harbour-lights-score',
      'rc-headshot-reuse',
      'rc-script-title',
    ]);
    expect(list.items.every((item) => item.status === 'open' && item.synthetic)).toBe(true);
    expect(response.body).not.toMatch(/"email"|"phone"|"address"|@example\.test/);
  });

  it('takes an item down on a confirmed complaint and audits it first', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const reason = 'The listing uses her headshot without permission.';
    const response = await decide('rc-headshot-reuse', { decision: 'remove', reason });
    expect(response.statusCode).toBe(200);
    expect(rightsComplaintSchema.parse(response.json())).toMatchObject({
      status: 'removed',
      decidedBy: 'Mei Tanaka (preview)',
    });
    expect(audit.records[0]).toMatchObject({
      action: 'rights.decide',
      reason,
      target: { type: 'listing', id: 'lst-extras-evening-shoot' },
      details: { decision: 'remove', complaint: 'rc-headshot-reuse', claim: 'likeness' },
    });
    // Decided complaints drop to the end of the queue.
    const list = rightsComplaintListSchema.parse(
      (await get('/admin/v1/rights-complaints', 'moderator')).json(),
    );
    expect(list.items.at(-1)!.id).toBe('rc-headshot-reuse');
  });

  it('will not take an item down on an unconfirmed complaint, but can ask or reject', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const reason = 'A similar title alone is not a copyright claim.';
    const refused = await decide('rc-script-title', { decision: 'remove', reason });
    expect(refused.statusCode).toBe(409);
    const error = errorResponseSchema.parse(refused.json()).error;
    expect(error.message).toMatch(/Halden Literary has not confirmed/);
    expect(error.details).toEqual({ status: 'statement_unconfirmed' });
    expect(audit.records).toHaveLength(0);
    const asked = await decide('rc-script-title', { decision: 'request_info', reason });
    expect(rightsComplaintSchema.parse(asked.json()).status).toBe('info_requested');
  });

  it('rejects a complaint, and refuses a second decision, an unknown complaint and a missing reason', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const reason = 'The recording in the reel is a different one.';
    const rejected = await decide('rc-harbour-lights-score', { decision: 'reject', reason });
    expect(rightsComplaintSchema.parse(rejected.json()).status).toBe('rejected');
    const again = await decide('rc-harbour-lights-score', { decision: 'remove', reason });
    expect(again.statusCode).toBe(409);
    expect(errorResponseSchema.parse(again.json()).error.details).toEqual({ status: 'rejected' });
    expect((await decide('rc-nope', { decision: 'reject', reason })).statusCode).toBe(404);
    expect(
      (await decide('rc-headshot-reuse', { decision: 'remove', reason: 'no' })).statusCode,
    ).toBe(400);
    expect((await decide('rc-headshot-reuse', { decision: 'delete', reason })).statusCode).toBe(
      400,
    );
    expect(audit.records).toHaveLength(1);
  });

  it('decides nothing when the audit record cannot be written', async () => {
    app = await createTestApp({ audit: failing() });
    const response = await decide('rc-headshot-reuse', {
      decision: 'remove',
      reason: 'The listing uses her headshot without permission.',
    });
    expect(response.statusCode).toBe(503);
    const list = rightsComplaintListSchema.parse(
      (await get('/admin/v1/rights-complaints', 'moderator')).json(),
    );
    expect(list.items.every((item) => item.status === 'open')).toBe(true);
  });

  it('verification officers and support agents are refused', async () => {
    app = await createTestApp();
    expect((await get('/admin/v1/rights-complaints', 'verification_officer')).statusCode).toBe(403);
    expect(
      (
        await decide(
          'rc-headshot-reuse',
          { decision: 'remove', reason: 'The listing uses her headshot.' },
          'support_agent',
        )
      ).statusCode,
    ).toBe(403);
  });

  it('the overview counts the live complaints queue', async () => {
    app = await createTestApp();
    const queue = async () =>
      adminOverviewSchema
        .parse((await get('/admin/v1/overview', 'moderator')).json())
        .queues.find((item) => item.module === 'ip');
    expect(await queue()).toMatchObject({ waiting: 3, oldestHours: 80, targetHours: 72 });
    await decide('rc-harbour-lights-score', {
      decision: 'reject',
      reason: 'The recording in the reel is a different one.',
    });
    expect(await queue()).toMatchObject({ waiting: 2, oldestHours: 30 });
  });

  it('with demo content off both lists are empty, not invented', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get('/admin/v1/partner-organizations')).json()).toEqual({
      items: [],
      demo: false,
    });
    expect((await get('/admin/v1/rights-complaints', 'moderator')).json()).toEqual({
      items: [],
      targetHours: 72,
      demo: false,
    });
  });
});
