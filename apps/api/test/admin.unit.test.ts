// Agency admin API (slice 3): independent, server-enforced staff authorization and audit.
import {
  adminOverviewSchema,
  auditResponseSchema,
  errorResponseSchema,
  parseApiEnv,
  rolePermissions,
  staffCan,
  staffIdentitySchema,
  staffRoles,
  verificationListSchema,
  type StaffPermission,
  type StaffRole,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { AdminRouteAccessError } from '../src/access';
import { createMemoryAuditStore } from '../src/admin/audit';
import { PREVIEW_ROLE_HEADER } from '../src/admin/preview';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const as = (role: string) => ({ [PREVIEW_ROLE_HEADER]: role });
const roles = staffRoles.map((role) => role.key);
const REASON = 'Company record and domain verified.';

const ROUTES: {
  method: 'GET' | 'POST';
  url: string;
  permission: StaffPermission;
  payload?: object;
  /** The success status, when it is not 200. */
  status?: number;
}[] = [
  { method: 'GET', url: '/admin/v1/me', permission: 'overview.read' },
  { method: 'GET', url: '/admin/v1/overview', permission: 'overview.read' },
  { method: 'GET', url: '/admin/v1/verification-cases', permission: 'organizations.verify' },
  {
    method: 'POST',
    url: '/admin/v1/verification-cases/vc-ridgeway/decision',
    permission: 'organizations.verify',
    payload: { decision: 'approve', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/listing-reviews', permission: 'listings.review' },
  {
    method: 'POST',
    url: '/admin/v1/listing-reviews/lr-harbor-market-scene/decision',
    permission: 'listings.review',
    payload: { decision: 'approve', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/content-reports', permission: 'reports.review' },
  {
    method: 'POST',
    url: '/admin/v1/content-reports/rp-fee-casting/decision',
    permission: 'reports.review',
    payload: { decision: 'remove', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/people', permission: 'people.read' },
  { method: 'GET', url: '/admin/v1/people/mem-amara', permission: 'people.read' },
  {
    method: 'POST',
    url: '/admin/v1/people/mem-amara/action',
    permission: 'people.act',
    payload: { action: 'restrict', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/submission-flags', permission: 'submissions.oversee' },
  {
    method: 'POST',
    url: '/admin/v1/submission-flags/sf-salt-road-withdrawn/decision',
    permission: 'submissions.oversee',
    payload: { decision: 'end_access', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/partner-organizations', permission: 'seats.manage' },
  {
    method: 'GET',
    url: '/admin/v1/partner-organizations/org-harbor-lane',
    permission: 'seats.manage',
  },
  {
    method: 'POST',
    url: '/admin/v1/partner-organizations/org-harbor-lane/seat-removal',
    permission: 'seats.manage',
    payload: { seatId: 'seat-ben', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/rights-complaints', permission: 'ip.review' },
  {
    method: 'POST',
    url: '/admin/v1/rights-complaints/rc-headshot-reuse/decision',
    permission: 'ip.review',
    payload: { decision: 'remove', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/profile-reviews', permission: 'profiles.review' },
  {
    method: 'POST',
    url: '/admin/v1/profile-reviews/pr-victor-credits/decision',
    permission: 'profiles.review',
    payload: { decision: 'hide', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/support-requests', permission: 'support.handle' },
  {
    method: 'POST',
    url: '/admin/v1/support-requests/sr-cannot-withdraw/decision',
    permission: 'support.handle',
    payload: { decision: 'resolve', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/appeals', permission: 'appeals.review' },
  {
    method: 'POST',
    // Originally decided by the verification officer, who holds no appeals permission,
    // so every role that may decide appeals may decide this one.
    url: '/admin/v1/appeals/ap-verification-denied/decision',
    permission: 'appeals.review',
    payload: { decision: 'uphold', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/partner-status-requests', permission: 'partners.review' },
  {
    method: 'POST',
    url: '/admin/v1/partner-status-requests/ps-longshore/decision',
    permission: 'partners.review',
    payload: { decision: 'approve', reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/announcements', permission: 'news.publish' },
  {
    method: 'POST',
    url: '/admin/v1/announcements',
    permission: 'news.publish',
    payload: {
      title: 'A new announcement',
      body: 'Something every member should know about this week.',
      audience: 'everyone',
    },
    status: 201,
  },
  {
    method: 'POST',
    url: '/admin/v1/announcements/an-portfolio-tips/publication',
    permission: 'news.publish',
  },
  {
    method: 'POST',
    url: '/admin/v1/announcements/an-safety-guidance/withdrawal',
    permission: 'news.publish',
    payload: { reason: REASON },
  },
  { method: 'GET', url: '/admin/v1/insights', permission: 'insights.read' },
  { method: 'GET', url: '/admin/v1/system', permission: 'system.read' },
  { method: 'GET', url: '/admin/v1/staff', permission: 'staff.manage' },
  { method: 'GET', url: '/admin/v1/settings', permission: 'settings.manage' },
  { method: 'GET', url: '/admin/v1/audit-log', permission: 'audit.read_own' },
];

describe('admin access: who can reach what', () => {
  it('every admin route in the API is covered by the matrix below', async () => {
    app = await createTestApp();
    const spec = app.swagger() as { paths: Record<string, Record<string, unknown>> };
    const declared = Object.entries(spec.paths)
      .filter(([path]) => path.startsWith('/admin/'))
      .flatMap(([path, methods]) =>
        Object.keys(methods).map((method) => `${method.toUpperCase()} ${path}`),
      );
    const covered = ROUTES.map(
      (route) =>
        `${route.method} ${route.url.replace(/vc-ridgeway|lr-harbor-market-scene|rp-fee-casting|mem-amara|sf-salt-road-withdrawn|org-harbor-lane|rc-headshot-reuse|pr-victor-credits|sr-cannot-withdraw|ap-verification-denied|ps-longshore|an-portfolio-tips|an-safety-guidance/, '{id}')}`,
    );
    expect(declared.sort()).toEqual(covered.sort());
  });

  it.each(ROUTES.map((route) => [`${route.method} ${route.url}`, route] as const))(
    '%s: no identity is 401; each role is allowed or refused exactly as its permissions say',
    async (_name, route) => {
      for (const headers of [
        {},
        as('superuser'),
        as(''),
        { 'x-admin-preview-role': ['owner', 'owner'] as never },
      ]) {
        app = await createTestApp();
        const response = await app.inject({
          method: route.method,
          url: route.url,
          headers,
          payload: route.payload,
        });
        if (Array.isArray((headers as Record<string, unknown>)[PREVIEW_ROLE_HEADER])) {
          expect([route.status ?? 200, 401]).toContain(response.statusCode);
        } else {
          expect(response.statusCode, JSON.stringify(headers)).toBe(401);
          expect(errorResponseSchema.parse(response.json()).error.code).toBe('UNAUTHENTICATED');
        }
        await app.close();
      }
      for (const role of roles) {
        app = await createTestApp();
        const response = await app.inject({
          method: route.method,
          url: route.url,
          headers: as(role),
          payload: route.payload,
        });
        const allowed = staffCan(role, route.permission);
        expect(response.statusCode, `${role} ${route.url}`).toBe(
          allowed ? (route.status ?? 200) : 403,
        );
        if (!allowed)
          expect(errorResponseSchema.parse(response.json()).error.code).toBe('FORBIDDEN');
        await app.close();
      }
    },
  );

  it('member-style credentials and client claims grant nothing', async () => {
    app = await createTestApp();
    for (const headers of [
      { authorization: 'Bearer anything' },
      { cookie: 'session_token=abc; role=owner; admin=true' },
      { 'x-role': 'owner', 'x-admin': 'true', 'x-staff-permissions': 'staff.manage' },
    ]) {
      const response = await app.inject({ method: 'GET', url: '/admin/v1/overview', headers });
      expect(response.statusCode).toBe(401);
    }
  });

  it('a role cannot widen its own permissions through the request', async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: '/admin/v1/verification-cases?permissions=organizations.verify',
      headers: { ...as('analyst'), 'x-staff-permissions': 'organizations.verify' },
    });
    expect(response.statusCode).toBe(403);
  });

  it('with preview mode off, every admin route is 401 even with a valid role header', async () => {
    for (const route of ROUTES) {
      app = await createTestApp({ env: { ADMIN_PREVIEW: 'off' } });
      const response = await app.inject({
        method: route.method,
        url: route.url,
        headers: as('owner'),
        payload: route.payload,
      });
      expect(response.statusCode, route.url).toBe(401);
      await app.close();
    }
  });

  it('preview mode cannot be enabled in staging or production', () => {
    const base = { DATABASE_URL: 'postgres://u:p@localhost:5432/db' };
    for (const APP_ENV of ['staging', 'production']) {
      expect(() => parseApiEnv({ ...base, APP_ENV, ADMIN_PREVIEW: 'on' })).toThrow(/ADMIN_PREVIEW/);
    }
  });

  it('admin routes must declare a staff permission, and staff access is refused outside /admin', async () => {
    await expect(
      createTestApp({
        register: (instance) =>
          void instance.get('/admin/v1/open', { config: { access: 'public' } }, async () => 'x'),
      }),
    ).rejects.toBeInstanceOf(AdminRouteAccessError);
    await expect(
      createTestApp({
        register: (instance) =>
          void instance.get(
            '/admin/v1/member',
            { config: { access: 'authenticated' } },
            async () => 'x',
          ),
      }),
    ).rejects.toBeInstanceOf(AdminRouteAccessError);
    await expect(
      createTestApp({
        register: (instance) =>
          void instance.get(
            '/v1/staff-only',
            { config: { access: { staff: 'people.read' } } },
            async () => 'x',
          ),
      }),
    ).rejects.toBeInstanceOf(AdminRouteAccessError);
  });
});

describe('admin endpoints', () => {
  it('me returns the role, its permissions and the preview flag', async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: '/admin/v1/me',
      headers: as('moderator'),
    });
    const me = staffIdentitySchema.parse(response.json());
    expect(me).toMatchObject({ role: 'moderator', preview: true });
    expect(me.permissions).toEqual([...rolePermissions.moderator]);
  });

  it('overview shows only the queues a role may work', async () => {
    app = await createTestApp();
    const queuesFor = async (role: StaffRole) =>
      adminOverviewSchema
        .parse(
          (
            await app.inject({ method: 'GET', url: '/admin/v1/overview', headers: as(role) })
          ).json(),
        )
        .queues.map((q) => q.module);
    expect(await queuesFor('analyst')).toEqual([]);
    expect(await queuesFor('verification_officer')).toEqual([
      'verification',
      'listings',
      'partner_status',
    ]);
    expect(await queuesFor('moderator')).toEqual([
      'listings',
      'reports',
      'submissions',
      'ip',
      'profiles',
      'appeals',
    ]);
    expect(await queuesFor('support_agent')).toEqual(['support']);
    expect((await queuesFor('owner')).length).toBe(9);
  });

  it('the verification queue is longest-waiting first, with checks as evidence', async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: '/admin/v1/verification-cases',
      headers: as('verification_officer'),
    });
    const list = verificationListSchema.parse(response.json());
    expect(list.items.map((item) => item.id)).toEqual([
      'vc-northlight',
      'vc-bluecoat',
      'vc-ridgeway',
      'vc-asante',
    ]);
    expect(list.items[0]!.checks.length).toBeGreaterThan(0);
    expect(list.items.every((item) => item.synthetic)).toBe(true);
    expect(list.targetHours).toBe(48);
  });

  it('with demo content off the queues are empty, not invented', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    const list = await app.inject({
      method: 'GET',
      url: '/admin/v1/verification-cases',
      headers: as('owner'),
    });
    expect(list.json()).toEqual({ items: [], targetHours: 48, demo: false });
    const overview = await app.inject({
      method: 'GET',
      url: '/admin/v1/overview',
      headers: as('owner'),
    });
    expect(overview.json()).toEqual({ queues: [], demo: false });
  });
});

describe('decisions and the audit log', () => {
  const decide = (id: string, payload: object, role = 'verification_officer') =>
    app.inject({
      method: 'POST',
      url: `/admin/v1/verification-cases/${id}/decision`,
      headers: as(role),
      payload,
    });

  it('a decision needs a real reason', async () => {
    app = await createTestApp();
    for (const payload of [
      { decision: 'approve' },
      { decision: 'approve', reason: 'ok' },
      { decision: 'approve', reason: '          ' },
      { decision: 'maybe', reason: REASON },
    ]) {
      const response = await decide('vc-ridgeway', payload);
      expect(response.statusCode, JSON.stringify(payload)).toBe(400);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
    }
  });

  it('an approved case is recorded with who, what, why and the request id, then cannot be decided again', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const response = await decide('vc-ridgeway', { decision: 'approve', reason: `  ${REASON}  ` });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      id: 'vc-ridgeway',
      status: 'approved',
      decidedBy: 'Theo Lindqvist (preview)',
    });
    expect(audit.records).toHaveLength(1);
    expect(audit.records[0]).toMatchObject({
      actor: { id: 'preview-verification_officer', role: 'verification_officer' },
      action: 'verification.decide',
      target: { type: 'organization', id: 'org-ridgeway', label: 'Ridgeway Sound' },
      reason: REASON,
      outcome: 'allowed',
      details: { decision: 'approve', case: 'vc-ridgeway' },
      requestId: response.headers['x-request-id'],
    });
    expect(audit.records[0]!.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);

    const again = await decide('vc-ridgeway', { decision: 'deny', reason: REASON });
    expect(again.statusCode).toBe(409);
    expect(errorResponseSchema.parse(again.json()).error.code).toBe('CONFLICT');
    expect(audit.records).toHaveLength(1);
  });

  it('if the audit record cannot be written, the decision is not applied', async () => {
    const audit = createMemoryAuditStore();
    const failing = { ...audit, append: async () => Promise.reject(new Error('database down')) };
    app = await createTestApp({ audit: failing });
    const response = await decide('vc-ridgeway', { decision: 'deny', reason: REASON });
    expect(response.statusCode).toBe(503);
    const list = await app.inject({
      method: 'GET',
      url: '/admin/v1/verification-cases',
      headers: as('owner'),
    });
    expect(
      verificationListSchema.parse(list.json()).items.find((item) => item.id === 'vc-ridgeway')!
        .status,
    ).toBe('pending');
  });

  it('an unknown case is a 404 and writes nothing', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    expect((await decide('vc-nope', { decision: 'approve', reason: REASON })).statusCode).toBe(404);
    expect(audit.records).toHaveLength(0);
  });

  it('a refused attempt by a known staff member is audited as denied', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    expect(
      (await decide('vc-ridgeway', { decision: 'approve', reason: REASON }, 'support_agent'))
        .statusCode,
    ).toBe(403);
    expect(audit.records).toEqual([
      expect.objectContaining({
        actor: expect.objectContaining({ role: 'support_agent' }),
        action: 'access.denied',
        outcome: 'denied',
        details: {
          permission: 'organizations.verify',
          route: 'POST /admin/v1/verification-cases/:id/decision',
        },
      }),
    ]);
  });

  it('audit log: owners and administrators see everything; others only their own actions', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    await decide('vc-ridgeway', { decision: 'approve', reason: REASON });
    await decide(
      'vc-asante',
      { decision: 'deny', reason: 'Company registered too recently to verify.' },
      'owner',
    );
    const read = async (role: string) =>
      auditResponseSchema.parse(
        (await app.inject({ method: 'GET', url: '/admin/v1/audit-log', headers: as(role) })).json(),
      );

    const owner = await read('owner');
    expect(owner.scope).toBe('all');
    expect(owner.items.map((item) => item.details?.case)).toEqual(['vc-asante', 'vc-ridgeway']);

    const officer = await read('verification_officer');
    expect(officer.scope).toBe('own');
    expect(officer.items.map((item) => item.details?.case)).toEqual(['vc-ridgeway']);

    expect((await read('moderator')).items).toEqual([]);
    expect(
      (await app.inject({ method: 'GET', url: '/admin/v1/audit-log', headers: as('analyst') }))
        .statusCode,
    ).toBe(403);
  });

  it('audit log pages newest first and rejects a malformed cursor', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    for (const id of ['vc-northlight', 'vc-bluecoat', 'vc-ridgeway'])
      await decide(id, { decision: 'approve', reason: REASON }, 'owner');
    const first = auditResponseSchema.parse(
      (
        await app.inject({
          method: 'GET',
          url: '/admin/v1/audit-log?limit=2',
          headers: as('owner'),
        })
      ).json(),
    );
    expect(first.items).toHaveLength(2);
    const second = auditResponseSchema.parse(
      (
        await app.inject({
          method: 'GET',
          url: `/admin/v1/audit-log?limit=2&cursor=${first.nextCursor}`,
          headers: as('owner'),
        })
      ).json(),
    );
    expect(second.items.map((item) => item.details?.case)).toEqual(['vc-northlight']);
    expect(second.nextCursor).toBeUndefined();
    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/admin/v1/audit-log?cursor=nope',
          headers: as('owner'),
        })
      ).statusCode,
    ).toBe(400);
  });

  it('public and member routes are unaffected by a staff header', async () => {
    app = await createTestApp();
    expect(
      (await app.inject({ method: 'GET', url: '/v1/feed', headers: as('owner') })).statusCode,
    ).toBe(200);
  });
});
