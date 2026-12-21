// Organization inbox and reports sample (slice 11).
import {
  organizationInboxSchema,
  organizationThreadSchema,
  seatCan,
  seatRoles,
  workspaceReportSchema,
  type ApplicantBoard,
  type OrganizationInbox,
  type OrganizationThread,
  type Workspace,
  type WorkspaceReport,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp } from './helpers';

let app: FastifyInstance;
// Sample times are measured from "now"; hold the clock so two requests agree.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-21T12:00:00.000Z'));
});
afterEach(async () => {
  vi.useRealTimers();
  await app?.close();
});

const base = '/v1/workspace/sample';
const get = (url: string) => app.inject({ method: 'GET', url });
const query = (as?: string) => (as ? `?as=${as}` : '');
async function inbox(organizationId: string, as?: string) {
  const response = await get(`${base}/${organizationId}/inbox${query(as)}`);
  expect(response.statusCode).toBe(200);
  const body = response.json() as OrganizationInbox;
  expect(organizationInboxSchema.parse(body)).toEqual(body);
  return body;
}
async function report(organizationId: string, as?: string) {
  const response = await get(`${base}/${organizationId}/reports${query(as)}`);
  expect(response.statusCode).toBe(200);
  const body = response.json() as WorkspaceReport;
  expect(workspaceReportSchema.parse(body)).toEqual(body);
  return body;
}

describe('GET …/inbox', () => {
  it('holds conversations about applications and requests to people from talent search', async () => {
    app = await createTestApp();
    const body = await inbox('org-harbor-lane');
    expect(body).toMatchObject({ seat: 'admin', viewingAs: 'admin', synthetic: true });
    const kinds = new Set(body.threads.map((thread) => thread.topic.kind));
    expect(kinds).toEqual(new Set(['application', 'enquiry']));
    expect(new Set(body.threads.map((thread) => thread.id)).size).toBe(body.threads.length);
    // A request the person has not answered is never shown as a conversation in progress.
    for (const thread of body.threads) {
      if (thread.topic.kind === 'enquiry') {
        expect(thread).toMatchObject({ status: 'request_pending', messages: 1 });
        expect(thread.person.profileId).not.toBeNull();
      }
    }
    // Only seat holders who may contact people look after conversations.
    expect(new Set(body.threads.map((thread) => thread.handledBy))).toEqual(
      new Set(['Ruth Adeyemi', 'Ben Foster']),
    );
    expect(JSON.stringify(body)).not.toMatch(/@|https?:|\bemail\b|\bphone\b/i);
  });

  it('a conversation about an application is with someone that listing’s board shows as shortlisted', async () => {
    app = await createTestApp();
    const body = await inbox('org-harbor-lane');
    for (const thread of body.threads) {
      if (thread.topic.kind !== 'application') continue;
      const { listingId, applicantId } = thread.topic;
      const board = (
        await get(`${base}/org-harbor-lane/listings/${listingId}/applicants`)
      ).json() as ApplicantBoard;
      const applicant = board.applicants.find((candidate) => candidate.id === applicantId);
      expect(applicant).toMatchObject({ name: thread.person.name, stage: 'shortlisted' });
    }
  });

  it('is served only to seats that may contact people', async () => {
    app = await createTestApp();
    for (const role of seatRoles) {
      const response = await get(`${base}/org-harbor-lane/inbox?as=${role.key}`);
      expect(response.statusCode, role.key).toBe(
        seatCan(role.key, 'candidates.message') ? 200 : 404,
      );
    }
    // The fictional person holds a Reviewer seat here, so there is no inbox for them.
    expect((await get(`${base}/org-asante-films/inbox`)).statusCode).toBe(404);
    const asante = await inbox('org-asante-films', 'owner');
    expect(asante.threads.every((thread) => thread.handledBy === 'Kofi Asante')).toBe(true);
    expect(JSON.stringify(asante)).not.toMatch(/Harbor Lane|Ruth Adeyemi|Ben Foster/);
  });

  it('gives one answer for no seat, an unknown organization, a bad viewpoint value aside', async () => {
    app = await createTestApp();
    expect((await get(`${base}/org-northlight/inbox`)).statusCode).toBe(404);
    expect((await get(`${base}/org-nope/inbox`)).statusCode).toBe(404);
    expect((await get(`${base}/org-harbor-lane/inbox?as=superuser`)).statusCode).toBe(400);
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get(`${base}/org-harbor-lane/inbox`)).statusCode).toBe(404);
    expect((await get(`${base}/org-harbor-lane/reports`)).statusCode).toBe(404);
  });
});

describe('GET …/inbox/{threadId}', () => {
  it('returns the messages the summary describes, oldest first, each with who wrote it', async () => {
    app = await createTestApp();
    const body = await inbox('org-harbor-lane');
    for (const summary of body.threads) {
      const response = await get(`${base}/org-harbor-lane/inbox/${summary.id}`);
      expect(response.statusCode).toBe(200);
      const detail = response.json() as OrganizationThread;
      expect(organizationThreadSchema.parse(detail)).toEqual(detail);
      expect(detail.thread).toEqual(summary);
      expect(detail.messages).toHaveLength(summary.messages);
      const times = detail.messages.map((message) => message.sentAt);
      expect([...times].sort()).toEqual(times);
      expect(detail.messages.at(-1)!.sentAt).toBe(summary.lastMessageAt);
      for (const message of detail.messages) {
        expect(message.author).toBe(
          message.from === 'person' ? summary.person.name : summary.handledBy,
        );
      }
      // "Needs a reply" means the person wrote last; "waiting" means the organization did.
      const last = detail.messages.at(-1)!.from;
      if (summary.status === 'needs_reply') expect(last).toBe('person');
      if (summary.status === 'waiting' || summary.status === 'request_pending') {
        expect(last).toBe('organization');
      }
    }
  });

  it('gives one answer for an unknown conversation, another organization’s, and a seat without the inbox', async () => {
    app = await createTestApp();
    const harbor = (await inbox('org-harbor-lane')).threads[0]!.id;
    const responses = await Promise.all(
      [
        `${base}/org-harbor-lane/inbox/th-nope`,
        `${base}/org-asante-films/inbox/${harbor}?as=owner`,
        `${base}/org-harbor-lane/inbox/${harbor}?as=reviewer`,
        `${base}/org-northlight/inbox/${harbor}`,
      ].map(get),
    );
    for (const response of responses) expect(response.statusCode).toBe(404);
    const bodies = responses.map((response) => {
      const { error } = response.json() as { error: { code: string; message: string } };
      return `${error.code} ${error.message}`;
    });
    expect(new Set(bodies).size).toBe(1);
  });

  it('cannot be written to', async () => {
    app = await createTestApp();
    const id = (await inbox('org-harbor-lane')).threads[0]!.id;
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      for (const url of [`${base}/org-harbor-lane/inbox`, `${base}/org-harbor-lane/inbox/${id}`]) {
        expect((await app.inject({ method, url })).statusCode, `${method} ${url}`).toBe(404);
      }
    }
  });
});

describe('GET …/reports', () => {
  it('counts each listing exactly as the dashboard and the review board do', async () => {
    app = await createTestApp();
    const body = await report('org-harbor-lane');
    const workspace = (await get(`${base}/org-harbor-lane`)).json() as Workspace;
    const published = workspace.listings.filter((listing) => listing.opportunityId !== null);
    expect(body.listings.map((row) => row.listingId).sort()).toEqual(
      published.map((listing) => listing.id).sort(),
    );
    for (const row of body.listings) {
      const listing = published.find((candidate) => candidate.id === row.listingId)!;
      expect(row).toMatchObject({
        applications: listing.applicants!.total,
        awaiting: listing.applicants!.unreviewed,
        shortlisted: listing.applicants!.shortlisted,
      });
      expect(row.awaiting + row.reviewed + row.shortlisted + row.declined).toBe(row.applications);
    }
    expect(body.totals.listings).toBe(body.listings.length);
    expect(body.totals.applications).toBe(
      body.listings.reduce((sum, row) => sum + row.applications, 0),
    );
    expect(body.generatedAt).toBe('2026-12-21T12:00:00.000Z');
  });

  it('holds numbers only: no applicant is named', async () => {
    app = await createTestApp();
    const body = await report('org-harbor-lane');
    const board = (
      await get(`${base}/org-harbor-lane/listings/${body.listings[0]!.listingId}/applicants`)
    ).json() as ApplicantBoard;
    const text = JSON.stringify({ totals: body.totals, listings: body.listings });
    for (const applicant of board.applicants) expect(text).not.toContain(applicant.name);
    expect(Object.keys(body.listings[0]!).sort()).toEqual(
      [
        'applications',
        'awaiting',
        'declined',
        'listingId',
        'reviewed',
        'shortlisted',
        'state',
        'title',
      ].sort(),
    );
  });

  it('is served only to Admin and Owner seats, and never across organizations', async () => {
    app = await createTestApp();
    for (const role of seatRoles) {
      const response = await get(`${base}/org-harbor-lane/reports?as=${role.key}`);
      expect(response.statusCode, role.key).toBe(seatCan(role.key, 'reports.read') ? 200 : 404);
    }
    expect((await get(`${base}/org-asante-films/reports`)).statusCode).toBe(404);
    expect((await get(`${base}/org-northlight/reports`)).statusCode).toBe(404);
    const asante = await report('org-asante-films', 'owner');
    expect(asante.listings).toHaveLength(1);
    expect(JSON.stringify(asante)).not.toContain('Harbor Lane');
  });
});
