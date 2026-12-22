// Slice 13: member accounts and submission oversight. Staff-only, least-knowledge, audited.
import {
  adminOverviewSchema,
  errorResponseSchema,
  memberAccountDetailSchema,
  memberAccountListSchema,
  submissionFlagListSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryAuditStore } from '../src/admin/audit';
import { PREVIEW_ROLE_HEADER } from '../src/admin/preview';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const as = (role: string) => ({ [PREVIEW_ROLE_HEADER]: role });
const REASON = 'Asked applicants to pay for audition slots.';
const get = (url: string, role = 'support_agent') =>
  app.inject({ method: 'GET', url, headers: as(role) });
const people = async (query = '', role = 'support_agent') =>
  memberAccountListSchema.parse((await get(`/admin/v1/people${query}`, role)).json());
const act = (id: string, payload: object, role = 'moderator') =>
  app.inject({
    method: 'POST',
    url: `/admin/v1/people/${id}/action`,
    headers: as(role),
    payload,
  });
const decideFlag = (id: string, payload: object, role = 'moderator') =>
  app.inject({
    method: 'POST',
    url: `/admin/v1/submission-flags/${id}/decision`,
    headers: as(role),
    payload,
  });

describe('people directory', () => {
  it('lists accounts by name with masked addresses and nothing private', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/people');
    const list = memberAccountListSchema.parse(response.json());
    expect(list.total).toBe(11);
    expect(list.demo).toBe(true);
    const names = list.items.map((item) => item.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(list.items.every((item) => item.synthetic)).toBe(true);
    expect(list.items.find((item) => item.id === 'mem-amara')).toMatchObject({
      email: 'a••••@example.test',
      status: 'active',
      openReports: 0,
    });
    expect(response.body).not.toContain('amara.okafor@example.test');
    expect(response.body).not.toMatch(/"fullEmail"|"history"|"password"|"messages"/);
  });

  it('finds by part of a name, by standing, or by a whole email address only', async () => {
    app = await createTestApp();
    expect((await people('?q=okaf')).items.map((item) => item.id)).toEqual(['mem-amara']);
    expect((await people('?status=restricted')).items.map((item) => item.id)).toEqual([
      'mem-callum-reyes',
    ]);
    expect((await people('?status=suspended')).items.map((item) => item.id)).toEqual([
      'mem-brightway',
    ]);
    expect(
      (await people(`?q=${encodeURIComponent('amara.okafor@example.test')}`)).items.map(
        (item) => item.id,
      ),
    ).toEqual(['mem-amara']);
    // Part of an address must not work: it would let staff enumerate addresses.
    expect((await people(`?q=${encodeURIComponent('@example.test')}`)).items).toEqual([]);
    expect((await people(`?q=${encodeURIComponent('amara.okafor@')}`)).items).toEqual([]);
    expect((await people('?q=nobody-here')).items).toEqual([]);
  });

  it('rejects an unknown standing or an over-long search', async () => {
    app = await createTestApp();
    expect((await get('/admin/v1/people?status=banned')).statusCode).toBe(400);
    expect((await get(`/admin/v1/people?q=${'x'.repeat(81)}`)).statusCode).toBe(400);
  });

  it('opening one account is recorded, and shows its history with who and why', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const response = await get('/admin/v1/people/mem-callum-reyes');
    expect(response.statusCode).toBe(200);
    const detail = memberAccountDetailSchema.parse(response.json());
    expect(detail).toMatchObject({
      status: 'restricted',
      openReports: 6,
      email: 'c••••@example.test',
    });
    expect(detail.history.map((event) => event.action)).toEqual(['restrict', 'joined']);
    expect(detail.history[0]).toMatchObject({ by: 'Mei Tanaka' });
    expect(response.body).not.toContain('callum.reyes@example.test');
    expect(audit.records).toHaveLength(1);
    expect(audit.records[0]).toMatchObject({
      actor: { role: 'support_agent' },
      action: 'person.view',
      target: { type: 'person', id: 'mem-callum-reyes', label: 'Callum Reyes' },
      outcome: 'allowed',
    });
  });

  it('if the view cannot be recorded, the account is not shown', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({
      audit: { ...audit, append: async () => Promise.reject(new Error('database down')) },
    });
    const response = await get('/admin/v1/people/mem-amara');
    expect(response.statusCode).toBe(503);
    expect(response.body).not.toContain('Amara');
  });

  it('an unknown account is a 404 and records nothing', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    expect((await get('/admin/v1/people/mem-nope')).statusCode).toBe(404);
    expect((await act('mem-nope', { action: 'restrict', reason: REASON })).statusCode).toBe(404);
    expect(audit.records).toHaveLength(0);
  });
});

describe('account actions', () => {
  it('a support agent can look up accounts but cannot act on them', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const refused = await act(
      'mem-victor-hale',
      { action: 'suspend', reason: REASON },
      'support_agent',
    );
    expect(refused.statusCode).toBe(403);
    expect(audit.records).toEqual([
      expect.objectContaining({
        action: 'access.denied',
        outcome: 'denied',
        details: { permission: 'people.act', route: 'POST /admin/v1/people/:id/action' },
      }),
    ]);
    expect((await people('?q=victor')).items[0]!.status).toBe('active');
  });

  it('roles with no people permission cannot read or act', async () => {
    app = await createTestApp();
    for (const role of ['verification_officer', 'analyst', 'editor']) {
      expect((await get('/admin/v1/people', role)).statusCode, role).toBe(403);
      expect((await get('/admin/v1/people/mem-amara', role)).statusCode, role).toBe(403);
      expect(
        (await act('mem-amara', { action: 'restrict', reason: REASON }, role)).statusCode,
        role,
      ).toBe(403);
    }
  });

  it('an action needs a known choice and a real reason', async () => {
    app = await createTestApp();
    for (const payload of [
      { action: 'suspend' },
      { action: 'suspend', reason: 'bad' },
      { action: 'delete', reason: REASON },
      { action: 'make_admin', reason: REASON },
    ]) {
      const response = await act('mem-victor-hale', payload);
      expect(response.statusCode, JSON.stringify(payload)).toBe(400);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('VALIDATION_FAILED');
    }
  });

  it('restrict, suspend and reinstate are audited and added to the account history', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const steps = [
      ['restrict', 'active', 'restricted'],
      ['suspend', 'restricted', 'suspended'],
      ['reinstate', 'suspended', 'active'],
    ] as const;
    for (const [action, from, to] of steps) {
      const response = await act('mem-victor-hale', { action, reason: REASON });
      expect(response.statusCode, action).toBe(200);
      const detail = memberAccountDetailSchema.parse(response.json());
      expect(detail.status).toBe(to);
      expect(detail.history[0]).toMatchObject({ action, reason: REASON });
      expect(detail.history[0]!.by).toContain('(preview)');
      expect(audit.records.at(-1)).toMatchObject({
        actor: { role: 'moderator' },
        action: `person.${action}`,
        target: { type: 'person', id: 'mem-victor-hale', label: 'Victor Hale' },
        reason: REASON,
        outcome: 'allowed',
        details: { from, to },
      });
    }
    expect(audit.records).toHaveLength(3);
  });

  it('an action that does not apply to the current standing is refused and changes nothing', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    for (const [id, action] of [
      ['mem-amara', 'reinstate'],
      ['mem-callum-reyes', 'restrict'],
      ['mem-brightway', 'suspend'],
    ] as const) {
      const response = await act(id, { action, reason: REASON });
      expect(response.statusCode, `${id} ${action}`).toBe(409);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('CONFLICT');
    }
    expect(audit.records).toHaveLength(0);
  });

  it('if the audit record cannot be written, the account is unchanged', async () => {
    const audit = createMemoryAuditStore();
    let fail = true;
    app = await createTestApp({
      audit: {
        ...audit,
        append: async (record) =>
          fail ? Promise.reject(new Error('database down')) : audit.append(record),
      },
    });
    expect((await act('mem-victor-hale', { action: 'suspend', reason: REASON })).statusCode).toBe(
      503,
    );
    fail = false;
    const detail = memberAccountDetailSchema.parse(
      (await get('/admin/v1/people/mem-victor-hale')).json(),
    );
    expect(detail.status).toBe('active');
    expect(detail.history.map((event) => event.action)).toEqual(['joined']);
  });
});

describe('submission oversight', () => {
  it('lists flags longest-waiting first, with facts about the submission and never the work', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/submission-flags', 'moderator');
    const list = submissionFlagListSchema.parse(response.json());
    expect(list.items.map((item) => item.id)).toEqual([
      'sf-salt-road-withdrawn',
      'sf-night-bus-complaint',
      'sf-low-tide-held',
    ]);
    expect(list.targetHours).toBe(24);
    expect(list.items[0]).toMatchObject({
      kind: 'access_after_withdrawal',
      status: 'open',
      synthetic: true,
      submission: {
        title: 'The Salt Road',
        workType: 'Screenplay',
        creator: 'Priya Shah',
        recipient: 'Northlight Pictures',
        seatsWithAccess: 3,
      },
    });
    expect(response.body).not.toMatch(/"content"|"file"|"url"|"preview"|"excerpt"|"download"/);
  });

  it('only owner, administrator and moderator may read or decide', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    for (const role of ['verification_officer', 'support_agent', 'analyst', 'editor']) {
      expect((await get('/admin/v1/submission-flags', role)).statusCode, role).toBe(403);
      expect(
        (
          await decideFlag(
            'sf-salt-road-withdrawn',
            { decision: 'end_access', reason: REASON },
            role,
          )
        ).statusCode,
        role,
      ).toBe(403);
    }
    expect(audit.records.every((record) => record.action === 'access.denied')).toBe(true);
    expect(audit.records).toHaveLength(8);
  });

  it('ending access is audited, closes the flag and leaves no seat with access', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const reason = 'The creator withdrew this work two days ago.';
    const response = await decideFlag('sf-salt-road-withdrawn', { decision: 'end_access', reason });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: 'access_ended',
      submission: { seatsWithAccess: 0 },
      decidedBy: expect.stringContaining('(preview)'),
    });
    expect(audit.records).toHaveLength(1);
    expect(audit.records[0]).toMatchObject({
      action: 'submission.decide',
      target: { type: 'submission', id: 'sub-salt-road', label: 'The Salt Road' },
      reason,
      outcome: 'allowed',
      details: {
        decision: 'end_access',
        flag: 'sf-salt-road-withdrawn',
        kind: 'access_after_withdrawal',
      },
    });
    expect(
      (await decideFlag('sf-salt-road-withdrawn', { decision: 'no_action', reason })).statusCode,
    ).toBe(409);
    expect(audit.records).toHaveLength(1);
  });

  it('closing with no action leaves access as it was', async () => {
    app = await createTestApp();
    const response = await decideFlag('sf-low-tide-held', {
      decision: 'no_action',
      reason: 'The recipient confirmed a decision is due this week.',
    });
    expect(response.json()).toMatchObject({
      status: 'cleared',
      submission: { seatsWithAccess: 4 },
    });
  });

  it('a decision needs a known choice and a reason; staff cannot ask to open the work', async () => {
    app = await createTestApp();
    for (const payload of [
      { decision: 'end_access' },
      { decision: 'end_access', reason: 'no' },
      { decision: 'open_work', reason: REASON },
    ])
      expect((await decideFlag('sf-night-bus-complaint', payload)).statusCode).toBe(400);
    expect(
      (await decideFlag('sf-nope', { decision: 'no_action', reason: REASON })).statusCode,
    ).toBe(404);
  });

  it('if the audit record cannot be written, access is unchanged', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({
      audit: { ...audit, append: async () => Promise.reject(new Error('database down')) },
    });
    expect(
      (await decideFlag('sf-salt-road-withdrawn', { decision: 'end_access', reason: REASON }))
        .statusCode,
    ).toBe(503);
    const list = submissionFlagListSchema.parse(
      (await get('/admin/v1/submission-flags', 'owner')).json(),
    );
    expect(list.items[0]).toMatchObject({ status: 'open', submission: { seatsWithAccess: 3 } });
  });
});

describe('overview and demo gating', () => {
  it('the overview counts flagged submissions and follows decisions', async () => {
    app = await createTestApp();
    const queue = async () =>
      adminOverviewSchema
        .parse((await get('/admin/v1/overview', 'moderator')).json())
        .queues.find((item) => item.module === 'submissions')!;
    expect(await queue()).toMatchObject({ waiting: 3, oldestHours: 28, targetHours: 24 });
    await decideFlag('sf-salt-road-withdrawn', { decision: 'end_access', reason: REASON });
    expect(await queue()).toMatchObject({ waiting: 2, oldestHours: 11 });
  });

  it('with demo content off there are no accounts and no flags', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get('/admin/v1/people')).json()).toEqual({ items: [], total: 0, demo: false });
    expect((await get('/admin/v1/people/mem-amara')).statusCode).toBe(404);
    expect((await get('/admin/v1/submission-flags', 'owner')).json()).toEqual({
      items: [],
      targetHours: 24,
      demo: false,
    });
  });
});
