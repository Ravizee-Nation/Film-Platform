// Slice 15: profile review, support, announcements, insights, system, staff and settings.
import {
  adminOverviewSchema,
  announcementListSchema,
  announcementSchema,
  errorResponseSchema,
  insightsSchema,
  platformSettingsSchema,
  staffCaseListSchema,
  staffCaseSchema,
  staffDirectorySchema,
  systemStatusSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryAuditStore } from '../src/admin/audit';
import { PREVIEW_ROLE_HEADER } from '../src/admin/preview';
import { createTestApp, fakeDatabase } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const as = (role: string) => ({ [PREVIEW_ROLE_HEADER]: role });
const REASON = 'Checked against the public record.';
const get = (url: string, role: string) => app.inject({ method: 'GET', url, headers: as(role) });
const post = (url: string, role: string, payload?: object) =>
  app.inject({ method: 'POST', url, headers: as(role), payload });
const failing = () => ({
  ...createMemoryAuditStore(),
  append: async () => Promise.reject(new Error('database down')),
});
const DRAFT = {
  title: 'Winter showcase dates',
  body: 'The winter showcase runs from 12 to 14 February. Applications open in January.',
  audience: 'creators',
};

describe('profile review and support queues', () => {
  it('lists each queue longest-waiting first with nothing private', async () => {
    app = await createTestApp();
    const profiles = await get('/admin/v1/profile-reviews', 'moderator');
    const list = staffCaseListSchema.parse(profiles.json());
    expect(list.targetHours).toBe(48);
    expect(list.items.map((item) => item.id)).toEqual([
      'pr-victor-credits',
      'pr-teodora-headline',
      'pr-jordan-photo',
    ]);
    const support = await get('/admin/v1/support-requests', 'support_agent');
    expect(staffCaseListSchema.parse(support.json())).toMatchObject({ targetHours: 24 });
    for (const body of [profiles.body, support.body]) {
      expect(body).not.toMatch(/@example\.test|"email"|"phone"|"password"/);
    }
  });

  it('records a decision with its reason, audits it first, and moves the case to the end', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const response = await post(
      '/admin/v1/profile-reviews/pr-victor-credits/decision',
      'moderator',
      {
        decision: 'hide',
        reason: REASON,
      },
    );
    expect(staffCaseSchema.parse(response.json())).toMatchObject({
      status: 'hidden',
      decidedBy: 'Mei Tanaka (preview)',
    });
    expect(audit.records[0]).toMatchObject({
      action: 'profile.review',
      reason: REASON,
      target: { type: 'profile', id: 'pr-victor-credits', label: 'Victor Hale' },
      details: { decision: 'hide' },
    });
    const list = staffCaseListSchema.parse(
      (await get('/admin/v1/profile-reviews', 'moderator')).json(),
    );
    expect(list.items.at(-1)!.id).toBe('pr-victor-credits');
    const again = await post('/admin/v1/profile-reviews/pr-victor-credits/decision', 'moderator', {
      decision: 'clear',
      reason: REASON,
    });
    expect(again.statusCode).toBe(409);
    expect(errorResponseSchema.parse(again.json()).error.details).toEqual({ status: 'hidden' });
  });

  it('each queue takes only its own decisions and roles', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const support = '/admin/v1/support-requests/sr-cannot-withdraw/decision';
    expect(
      (await post(support, 'support_agent', { decision: 'hide', reason: REASON })).statusCode,
    ).toBe(400);
    expect(
      (await post(support, 'support_agent', { decision: 'resolve', reason: 'ok' })).statusCode,
    ).toBe(400);
    expect(
      (await post(support, 'moderator', { decision: 'resolve', reason: REASON })).statusCode,
    ).toBe(403);
    expect(
      (
        await post('/admin/v1/support-requests/sr-nope/decision', 'support_agent', {
          decision: 'resolve',
          reason: REASON,
        })
      ).statusCode,
    ).toBe(404);
    expect(audit.records.map((record) => record.action)).toEqual(['access.denied']);
    const escalated = await post(support, 'support_agent', {
      decision: 'escalate',
      reason: REASON,
    });
    expect(staffCaseSchema.parse(escalated.json()).status).toBe('escalated');
  });

  it('decides nothing when the audit record cannot be written', async () => {
    app = await createTestApp({ audit: failing() });
    const response = await post(
      '/admin/v1/support-requests/sr-cannot-withdraw/decision',
      'support_agent',
      {
        decision: 'resolve',
        reason: REASON,
      },
    );
    expect(response.statusCode).toBe(503);
    const list = staffCaseListSchema.parse(
      (await get('/admin/v1/support-requests', 'support_agent')).json(),
    );
    expect(list.items.every((item) => item.status === 'open')).toBe(true);
  });

  it('the overview counts both queues live', async () => {
    app = await createTestApp();
    const queues = async (role: string) =>
      adminOverviewSchema.parse((await get('/admin/v1/overview', role)).json()).queues;
    expect((await queues('support_agent'))[0]).toMatchObject({
      module: 'support',
      waiting: 3,
      oldestHours: 27,
      targetHours: 24,
    });
    await post('/admin/v1/support-requests/sr-cannot-withdraw/decision', 'support_agent', {
      decision: 'resolve',
      reason: REASON,
    });
    expect((await queues('support_agent'))[0]).toMatchObject({ waiting: 2, oldestHours: 8 });
    expect((await queues('moderator')).find((queue) => queue.module === 'profiles')).toMatchObject({
      waiting: 3,
      oldestHours: 52,
    });
  });
});

describe('announcements', () => {
  it('lists drafts and published announcements, newest first', async () => {
    app = await createTestApp();
    const list = announcementListSchema.parse(
      (await get('/admin/v1/announcements', 'editor')).json(),
    );
    expect(list.items.map((item) => [item.id, item.status])).toEqual([
      ['an-portfolio-tips', 'draft'],
      ['an-verification-times', 'published'],
      ['an-safety-guidance', 'published'],
    ]);
  });

  it('saves a draft, publishes it, then withdraws it with a reason; each step is audited', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const created = await post('/admin/v1/announcements', 'editor', DRAFT);
    expect(created.statusCode).toBe(201);
    const draft = announcementSchema.parse(created.json());
    expect(draft).toMatchObject({
      ...DRAFT,
      status: 'draft',
      author: 'Joss Abara (preview)',
      synthetic: false,
    });

    const tooSoon = await post(`/admin/v1/announcements/${draft.id}/withdrawal`, 'editor', {
      reason: REASON,
    });
    expect(tooSoon.statusCode).toBe(409);
    expect(errorResponseSchema.parse(tooSoon.json()).error.details).toEqual({ status: 'draft' });

    const published = announcementSchema.parse(
      (await post(`/admin/v1/announcements/${draft.id}/publication`, 'administrator')).json(),
    );
    expect(published).toMatchObject({ status: 'published', publishedBy: 'Sana Iqbal (preview)' });
    expect(published.publishedAt).toBeTruthy();
    expect(
      (await post(`/admin/v1/announcements/${draft.id}/publication`, 'editor')).statusCode,
    ).toBe(409);

    expect(
      (await post(`/admin/v1/announcements/${draft.id}/withdrawal`, 'editor', { reason: 'no' }))
        .statusCode,
    ).toBe(400);
    const withdrawn = announcementSchema.parse(
      (
        await post(`/admin/v1/announcements/${draft.id}/withdrawal`, 'editor', { reason: REASON })
      ).json(),
    );
    expect(withdrawn).toMatchObject({ status: 'withdrawn', withdrawnBy: 'Joss Abara (preview)' });
    const final = await post(`/admin/v1/announcements/${draft.id}/publication`, 'editor');
    expect(final.statusCode).toBe(409);
    expect(errorResponseSchema.parse(final.json()).error.message).toMatch(
      /withdrawn and cannot be changed/,
    );

    expect(audit.records.map((record) => [record.action, record.reason])).toEqual([
      ['announcement.draft', undefined],
      ['announcement.publish', undefined],
      ['announcement.withdraw', REASON],
    ]);
  });

  it('refuses a bad draft, an unknown announcement, and a role without the permission', async () => {
    app = await createTestApp();
    expect(
      (await post('/admin/v1/announcements', 'editor', { ...DRAFT, title: 'Hi' })).statusCode,
    ).toBe(400);
    expect(
      (await post('/admin/v1/announcements', 'editor', { ...DRAFT, audience: 'investors' }))
        .statusCode,
    ).toBe(400);
    expect((await post('/admin/v1/announcements/an-nope/publication', 'editor')).statusCode).toBe(
      404,
    );
    expect((await post('/admin/v1/announcements', 'moderator', DRAFT)).statusCode).toBe(403);
  });

  it('saves and publishes nothing when the audit record cannot be written', async () => {
    app = await createTestApp({ audit: failing() });
    expect((await post('/admin/v1/announcements', 'editor', DRAFT)).statusCode).toBe(503);
    expect(
      (await post('/admin/v1/announcements/an-portfolio-tips/publication', 'editor')).statusCode,
    ).toBe(503);
    const list = announcementListSchema.parse(
      (await get('/admin/v1/announcements', 'editor')).json(),
    );
    expect(list.items).toHaveLength(3);
    expect(list.items[0]).toMatchObject({ id: 'an-portfolio-tips', status: 'draft' });
  });
});

describe('insights, system, staff and settings', () => {
  it('insights are totals, with small counts withheld', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/insights', 'analyst');
    const insights = insightsSchema.parse(response.json());
    expect(insights.groups.map((group) => group.heading)).toEqual([
      'Members',
      'Opportunities',
      'Partners',
      'Trust and safety',
    ]);
    const figures = insights.groups.flatMap((group) => group.figures);
    expect(figures.find((figure) => figure.label === 'Applications sent')!.value).toBe(1384);
    // 3, 2 and 1 are withheld; 0 is not.
    expect(figures.filter((figure) => figure.value === null).map((figure) => figure.label)).toEqual(
      [
        'Listings rejected by the agency',
        'Organizations denied verification',
        'Accounts suspended',
      ],
    );
    expect(figures.find((figure) => figure.label === 'Rights complaints')!.value).toBe(0);
    expect(response.body).not.toMatch(/"name"|"email"|mem-/);
    expect((await get('/admin/v1/insights', 'moderator')).statusCode).toBe(403);
  });

  it('system status reports the real database check and the modes that are on', async () => {
    app = await createTestApp();
    const status = systemStatusSchema.parse((await get('/admin/v1/system', 'analyst')).json());
    expect(status.environment).toBe('test');
    expect(status.checks.map((check) => [check.name, check.ok])).toEqual([
      ['API', true],
      ['Database', true],
      ['Demonstration content', false],
      ['Staff sign-in', false],
    ]);
    await app.close();
    app = await createTestApp({
      database: { ...fakeDatabase(), ping: async () => Promise.reject(new Error('down')) },
    });
    const down = systemStatusSchema.parse((await get('/admin/v1/system', 'owner')).json());
    expect(down.checks[1]).toMatchObject({
      ok: false,
      note: expect.stringMatching(/Not reachable/),
    });
  });

  it('the staff directory is for the agency owner only', async () => {
    app = await createTestApp();
    const directory = staffDirectorySchema.parse((await get('/admin/v1/staff', 'owner')).json());
    expect(directory.members).toHaveLength(8);
    expect(
      directory.members.filter((member) => !member.twoFactor).map((member) => member.name),
    ).toEqual(['Omar Haddad']);
    expect((await get('/admin/v1/staff', 'administrator')).statusCode).toBe(403);
    for (const [method, url] of [
      ['POST', '/admin/v1/staff'],
      ['PATCH', '/admin/v1/staff/staff-mei'],
      ['PUT', '/admin/v1/settings'],
    ] as const) {
      expect(
        (await app.inject({ method, url, headers: as('owner'), payload: {} })).statusCode,
      ).toBe(404);
    }
  });

  it('settings show the values the code and environment really use', async () => {
    app = await createTestApp();
    const settings = platformSettingsSchema.parse(
      (await get('/admin/v1/settings', 'owner')).json(),
    );
    const all = settings.groups.flatMap((group) => group.settings);
    expect(all.find((item) => item.label === 'Rights complaints')).toEqual({
      label: 'Rights complaints',
      value: '72 hours',
      source: 'code',
    });
    expect(all.find((item) => item.label === 'Demonstration content')).toMatchObject({
      value: 'On',
    });
    expect(all.find((item) => item.label === 'Environment')).toMatchObject({ value: 'test' });
    expect((await get('/admin/v1/settings', 'administrator')).statusCode).toBe(403);
  });

  it('with demo content off nothing is invented', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get('/admin/v1/profile-reviews', 'owner')).json()).toEqual({
      items: [],
      targetHours: 48,
      demo: false,
    });
    expect((await get('/admin/v1/announcements', 'owner')).json()).toEqual({
      items: [],
      demo: false,
    });
    expect(insightsSchema.parse((await get('/admin/v1/insights', 'owner')).json()).groups).toEqual(
      [],
    );
    expect((await get('/admin/v1/staff', 'owner')).json()).toEqual({ members: [], demo: false });
  });
});

// Slice 25: appeals and partner status.
describe('appeals', () => {
  const url = (id: string) => `/admin/v1/appeals/${id}/decision`;

  it('lists appeals longest-waiting first, naming who made the original decision', async () => {
    app = await createTestApp();
    const list = staffCaseListSchema.parse((await get('/admin/v1/appeals', 'moderator')).json());
    expect(list.targetHours).toBe(72);
    expect(list.items.map((item) => [item.id, item.originalDecisionBy])).toEqual([
      ['ap-listing-rejected', 'Mei Tanaka'],
      ['ap-profile-hidden', 'Sana Iqbal'],
      ['ap-verification-denied', 'Theo Lindqvist'],
    ]);
  });

  it('refuses the person who made the original decision, changes nothing, and audits the attempt', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    // The preview moderator is Mei Tanaka, who rejected this listing.
    const refused = await post(url('ap-listing-rejected'), 'moderator', {
      decision: 'uphold',
      reason: REASON,
    });
    expect(refused.statusCode).toBe(409);
    const error = errorResponseSchema.parse(refused.json()).error;
    expect(error.message).toMatch(/someone else must decide/);
    expect(error.details).toMatchObject({ status: 'same_reviewer' });
    const list = staffCaseListSchema.parse((await get('/admin/v1/appeals', 'moderator')).json());
    expect(list.items.find((item) => item.id === 'ap-listing-rejected')?.status).toBe('open');
    const rows = await audit.list({ limit: 10 });
    expect(rows[0]).toMatchObject({
      action: 'appeal.decide',
      outcome: 'denied',
      target: { id: 'ap-listing-rejected' },
      details: { refused: 'same_reviewer' },
    });
  });

  it('lets a different staff member decide, with the reason audited before the change', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const decided = await post(url('ap-listing-rejected'), 'administrator', {
      decision: 'overturn',
      reason: REASON,
    });
    expect(decided.statusCode).toBe(200);
    expect(staffCaseSchema.parse(decided.json())).toMatchObject({
      status: 'overturned',
      decidedBy: 'Sana Iqbal (preview)',
    });
    expect((await audit.list({ limit: 10 }))[0]).toMatchObject({
      action: 'appeal.decide',
      outcome: 'allowed',
      reason: REASON,
    });
    // The administrator's own earlier decision is closed to them too.
    expect(
      (
        await post(url('ap-profile-hidden'), 'administrator', {
          decision: 'uphold',
          reason: REASON,
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (await post(url('ap-listing-rejected'), 'owner', { decision: 'uphold', reason: REASON }))
        .statusCode,
    ).toBe(409); // already decided
  });

  it('needs a reason and a known decision, and applies nothing if the audit write fails', async () => {
    app = await createTestApp();
    for (const payload of [{ decision: 'overturn' }, { decision: 'delete', reason: REASON }]) {
      expect((await post(url('ap-verification-denied'), 'moderator', payload)).statusCode).toBe(
        400,
      );
    }
    await app.close();
    app = await createTestApp({ audit: failing() });
    expect(
      (
        await post(url('ap-verification-denied'), 'moderator', {
          decision: 'overturn',
          reason: REASON,
        })
      ).statusCode,
    ).toBe(503);
    const list = staffCaseListSchema.parse((await get('/admin/v1/appeals', 'moderator')).json());
    expect(list.items.every((item) => item.status === 'open')).toBe(true);
  });
});

describe('partner status requests', () => {
  it('is worked by verification staff and holds no financial details or offers', async () => {
    app = await createTestApp();
    const response = await get('/admin/v1/partner-status-requests', 'verification_officer');
    const list = staffCaseListSchema.parse(response.json());
    expect(list.items.map((item) => item.id)).toEqual([
      'ps-longshore',
      'ps-atlas',
      'ps-individual',
    ]);
    expect(response.body).not.toMatch(/[$£€]|net worth|income|accredit|@example\.test|"email"/i);
    expect((await get('/admin/v1/partner-status-requests', 'moderator')).statusCode).toBe(403);
    expect((await get('/admin/v1/appeals', 'verification_officer')).statusCode).toBe(403);
  });

  it('records approve, more information and decline, each audited', async () => {
    const audit = createMemoryAuditStore();
    app = await createTestApp({ audit });
    const decide = (id: string, decision: string) =>
      post(`/admin/v1/partner-status-requests/${id}/decision`, 'verification_officer', {
        decision,
        reason: REASON,
      });
    expect(staffCaseSchema.parse((await decide('ps-longshore', 'approve')).json()).status).toBe(
      'partner_approved',
    );
    expect(
      staffCaseSchema.parse((await decide('ps-atlas', 'more_information')).json()).status,
    ).toBe('information_requested');
    expect(staffCaseSchema.parse((await decide('ps-individual', 'decline')).json()).status).toBe(
      'partner_declined',
    );
    const rows = await audit.list({ limit: 10 });
    expect(rows.slice(0, 3).every((row) => row.action === 'partner_status.decide')).toBe(true);
  });

  it('both queues appear on the overview only for roles that work them', async () => {
    app = await createTestApp();
    const modules = async (role: string) =>
      adminOverviewSchema
        .parse((await get('/admin/v1/overview', role)).json())
        .queues.map((queue) => queue.module);
    expect(await modules('moderator')).toContain('appeals');
    expect(await modules('moderator')).not.toContain('partner_status');
    expect(await modules('verification_officer')).toContain('partner_status');
    expect(await modules('support_agent')).not.toContain('appeals');
  });
});
