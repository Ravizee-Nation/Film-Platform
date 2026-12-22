// Slice 12: listing approvals and the moderation queue. Staff-only, reasoned, audited.
import {
  adminOverviewSchema,
  contentReportListSchema,
  errorResponseSchema,
  listingReviewListSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryAuditStore } from '../src/admin/audit';
import { PREVIEW_ROLE_HEADER } from '../src/admin/preview';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const as = (role: string) => ({ [PREVIEW_ROLE_HEADER]: role });
const REASON = 'Pay, dates and location are clear.';

const get = (url: string, role = 'owner') => app.inject({ method: 'GET', url, headers: as(role) });
const listingQueue = async (role = 'owner') =>
  listingReviewListSchema.parse((await get('/admin/v1/listing-reviews', role)).json());
const reportQueue = async (role = 'owner') =>
  contentReportListSchema.parse((await get('/admin/v1/content-reports', role)).json());
const decideListing = (id: string, payload: object, role = 'moderator') =>
  app.inject({
    method: 'POST',
    url: `/admin/v1/listing-reviews/${id}/decision`,
    headers: as(role),
    payload,
  });
const decideReport = (id: string, payload: object, role = 'moderator') =>
  app.inject({
    method: 'POST',
    url: `/admin/v1/content-reports/${id}/decision`,
    headers: as(role),
    payload,
  });

describe('listing approvals', () => {
  it('the queue is longest-waiting first, with the checks and who sent each listing', async () => {
    app = await createTestApp();
    const list = await listingQueue('verification_officer');
    expect(list.items.map((item) => item.id)).toEqual([
      'lr-foundry-masterclass',
      'lr-harbor-market-scene',
      'lr-harbor-short-film',
      'lr-asante-sound',
    ]);
    expect(list.targetHours).toBe(24);
    expect(list.demo).toBe(true);
    expect(list.items.every((item) => item.synthetic && item.status === 'pending')).toBe(true);
    expect(list.items[0]).toMatchObject({
      listing: { kind: 'Programme', pay: 'Applicants pay a £45 registration fee' },
      organization: { name: 'Story Foundry Lab', verified: true },
      submittedBy: 'Imani Clarke',
    });
    expect(list.items[0]!.checks[0]).toMatchObject({ name: 'Fees', result: 'fail' });
  });

  it('a decision needs a known choice and a real reason', async () => {
    app = await createTestApp();
    for (const payload of [
      { decision: 'approve' },
      { decision: 'approve', reason: 'fine' },
      { decision: 'publish', reason: REASON },
    ]) {
      const response = await decideListing('lr-harbor-market-scene', payload);
      expect(response.statusCode, JSON.stringify(payload)).toBe(400);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
    }
    expect((await listingQueue()).items.every((item) => item.status === 'pending')).toBe(true);
  });

  it.each([
    ['approve', 'approved'],
    ['request_changes', 'changes_requested'],
    ['reject', 'rejected'],
  ] as const)(
    '%s is audited, takes effect, and cannot be decided again',
    async (decision, status) => {
      const audit = createMemoryAuditStore();
      app = await createTestApp({ audit });
      const response = await decideListing('lr-harbor-market-scene', { decision, reason: REASON });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        id: 'lr-harbor-market-scene',
        status,
        decidedBy: expect.stringContaining('(preview)'),
      });
      expect(audit.records).toHaveLength(1);
      expect(audit.records[0]).toMatchObject({
        actor: { id: 'preview-moderator', role: 'moderator' },
        action: 'listing.decide',
        target: {
          type: 'listing',
          id: 'lst-harbor-market-scene',
          label: 'Background artists for a market scene',
        },
        reason: REASON,
        outcome: 'allowed',
        details: { decision, case: 'lr-harbor-market-scene', organization: 'org-harbor-lane' },
        requestId: response.headers['x-request-id'],
      });

      const again = await decideListing('lr-harbor-market-scene', {
        decision: 'reject',
        reason: REASON,
      });
      expect(again.statusCode).toBe(409);
      expect(audit.records).toHaveLength(1);

      const list = await listingQueue();
      expect(list.items.at(-1)).toMatchObject({ id: 'lr-harbor-market-scene', status });
      expect(list.items.slice(0, -1).every((item) => item.status === 'pending')).toBe(true);
    },
  );

  it('a listing from an unverified organization cannot be approved, but can be sent back', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const refused = await decideListing('lr-asante-sound', { decision: 'approve', reason: REASON });
    expect(refused.statusCode).toBe(409);
    const error = errorResponseSchema.parse(refused.json()).error;
    expect(error.code).toBe('CONFLICT');
    expect(error.message).toMatch(/Asante Films is not verified yet/);
    expect(audit.records).toHaveLength(0);
    expect((await listingQueue()).items.find((item) => item.id === 'lr-asante-sound')!.status).toBe(
      'pending',
    );

    const sentBack = await decideListing('lr-asante-sound', {
      decision: 'request_changes',
      reason: 'Resubmit once the organization is verified.',
    });
    expect(sentBack.statusCode).toBe(200);
    expect(sentBack.json()).toMatchObject({ status: 'changes_requested' });
  });

  it('once the organization is verified, its listing can be approved', async () => {
    app = await createTestApp();
    const verified = await app.inject({
      method: 'POST',
      url: '/admin/v1/verification-cases/vc-asante/decision',
      headers: as('verification_officer'),
      payload: { decision: 'approve', reason: 'Company record and domain verified.' },
    });
    expect(verified.statusCode).toBe(200);
    expect(
      (await listingQueue()).items.find((item) => item.id === 'lr-asante-sound')!.organization
        .verified,
    ).toBe(true);
    const approved = await decideListing('lr-asante-sound', {
      decision: 'approve',
      reason: REASON,
    });
    expect(approved.statusCode).toBe(200);
    expect(approved.json()).toMatchObject({ status: 'approved', organization: { verified: true } });
  });

  it('if the audit record cannot be written, the listing stays pending', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({
      audit: { ...audit, append: async () => Promise.reject(new Error('database down')) },
    });
    const response = await decideListing('lr-harbor-market-scene', {
      decision: 'approve',
      reason: REASON,
    });
    expect(response.statusCode).toBe(503);
    expect(
      (await listingQueue()).items.find((item) => item.id === 'lr-harbor-market-scene')!.status,
    ).toBe('pending');
  });

  it('an unknown listing review is a 404 and writes nothing', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    expect(
      (await decideListing('lr-nope', { decision: 'approve', reason: REASON })).statusCode,
    ).toBe(404);
    expect(audit.records).toHaveLength(0);
  });

  it('a role without listings.review is refused, and the attempt is audited', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    for (const role of ['support_agent', 'analyst', 'editor']) {
      expect((await get('/admin/v1/listing-reviews', role)).statusCode, role).toBe(403);
      expect(
        (
          await decideListing(
            'lr-harbor-market-scene',
            { decision: 'approve', reason: REASON },
            role,
          )
        ).statusCode,
        role,
      ).toBe(403);
    }
    expect(audit.records.map((record) => record.action)).toEqual(
      Array.from({ length: 6 }, () => 'access.denied'),
    );
    expect(audit.records[1]!.details).toEqual({
      permission: 'listings.review',
      route: 'POST /admin/v1/listing-reviews/:id/decision',
    });
    expect((await listingQueue()).items.every((item) => item.status === 'pending')).toBe(true);
  });
});

describe('reports and moderation', () => {
  it('the queue is longest-waiting first and never names who reported', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/content-reports', 'moderator');
    const list = contentReportListSchema.parse(response.json());
    expect(list.items.map((item) => item.id)).toEqual([
      'rp-fee-casting',
      'rp-message-pressure',
      'rp-profile-impersonation',
      'rp-listing-spam',
      'rp-post-disagreement',
    ]);
    expect(list.targetHours).toBe(12);
    expect(list.items[0]).toMatchObject({
      category: 'scam',
      reportCount: 6,
      subject: { type: 'post', author: 'Callum Reyes' },
      status: 'open',
      synthetic: true,
    });
    expect(response.body).not.toMatch(/"reporter"|"reporters"|"reportedBy"/);
  });

  it('a verification officer cannot read or decide reports', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    expect((await get('/admin/v1/content-reports', 'verification_officer')).statusCode).toBe(403);
    expect(
      (
        await decideReport(
          'rp-fee-casting',
          { decision: 'remove', reason: REASON },
          'verification_officer',
        )
      ).statusCode,
    ).toBe(403);
    expect(audit.records.map((record) => [record.action, record.outcome])).toEqual([
      ['access.denied', 'denied'],
      ['access.denied', 'denied'],
    ]);
    expect((await reportQueue()).items.every((item) => item.status === 'open')).toBe(true);
  });

  it('a decision needs a known choice and a real reason', async () => {
    app = await createTestApp();
    for (const payload of [
      { decision: 'remove' },
      { decision: 'remove', reason: 'spam' },
      { decision: 'ban', reason: REASON },
    ]) {
      expect((await decideReport('rp-fee-casting', payload)).statusCode).toBe(400);
    }
  });

  it.each([
    ['remove', 'removed'],
    ['dismiss', 'dismissed'],
  ] as const)(
    '%s is audited, takes effect, and cannot be decided again',
    async (decision, status) => {
      const audit = createMemoryAuditStore();
      app = await createTestApp({ audit });
      const reason = 'Asks applicants to pay for an audition slot.';
      const response = await decideReport('rp-fee-casting', { decision, reason });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ id: 'rp-fee-casting', status });
      expect(audit.records).toHaveLength(1);
      expect(audit.records[0]).toMatchObject({
        actor: { role: 'moderator' },
        action: 'report.decide',
        target: { type: 'post', id: 'post-reported-fee', label: 'Post by Callum Reyes' },
        reason,
        outcome: 'allowed',
        details: { decision, case: 'rp-fee-casting', category: 'scam' },
      });
      // The audit record names the content, never the people who reported it.
      expect(JSON.stringify(audit.records[0])).not.toMatch(/reporter/i);

      expect(
        (await decideReport('rp-fee-casting', { decision: 'dismiss', reason })).statusCode,
      ).toBe(409);
      expect(audit.records).toHaveLength(1);
      expect((await reportQueue()).items.at(-1)).toMatchObject({ id: 'rp-fee-casting', status });
    },
  );

  it('if the audit record cannot be written, the report stays open', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({
      audit: { ...audit, append: async () => Promise.reject(new Error('database down')) },
    });
    expect(
      (await decideReport('rp-fee-casting', { decision: 'remove', reason: REASON })).statusCode,
    ).toBe(503);
    expect((await reportQueue()).items.find((item) => item.id === 'rp-fee-casting')!.status).toBe(
      'open',
    );
  });

  it('an unknown report is a 404', async () => {
    app = await createTestApp();
    expect((await decideReport('rp-nope', { decision: 'remove', reason: REASON })).statusCode).toBe(
      404,
    );
  });
});

describe('overview and demo gating', () => {
  it('the overview counts follow the queues as decisions are made', async () => {
    app = await createTestApp();
    const queue = async (module: string) =>
      adminOverviewSchema
        .parse((await get('/admin/v1/overview')).json())
        .queues.find((item) => item.module === module)!;
    expect(await queue('listings')).toMatchObject({ waiting: 4, oldestHours: 31, targetHours: 24 });
    expect(await queue('reports')).toMatchObject({ waiting: 5, oldestHours: 14, targetHours: 12 });
    await decideListing('lr-foundry-masterclass', {
      decision: 'reject',
      reason: 'Listings may not charge applicants a fee.',
    });
    await decideReport('rp-fee-casting', { decision: 'remove', reason: REASON });
    expect(await queue('listings')).toMatchObject({ waiting: 3, oldestHours: 20 });
    expect(await queue('reports')).toMatchObject({ waiting: 4, oldestHours: 7 });
  });

  it('each API instance starts from the same queue; decisions do not leak between them', async () => {
    app = await createTestApp();
    await decideReport('rp-fee-casting', { decision: 'remove', reason: REASON });
    await app.close();
    app = await createTestApp();
    expect((await reportQueue()).items.every((item) => item.status === 'open')).toBe(true);
  });

  it('with demo content off both queues are empty, not invented', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get('/admin/v1/listing-reviews')).json()).toEqual({
      items: [],
      targetHours: 24,
      demo: false,
    });
    expect((await get('/admin/v1/content-reports')).json()).toEqual({
      items: [],
      targetHours: 12,
      demo: false,
    });
    expect(
      (await decideListing('lr-harbor-market-scene', { decision: 'approve', reason: REASON }))
        .statusCode,
    ).toBe(404);
  });
});
