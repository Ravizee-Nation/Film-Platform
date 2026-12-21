// Applicant review sample (slice 9).
import {
  applicantBoardSchema,
  applicantDetailSchema,
  applicantNumbers,
  errorResponseSchema,
  seatRolePermissions,
  seatRoles,
  type ApplicantBoard,
  type ApplicantDetail,
  type Workspace,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_PEOPLE } from '../src/demo/directory';
import { DEMO_OPPORTUNITIES } from '../src/demo/opportunities';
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
async function board(organizationId: string, listingId: string, as?: string) {
  const response = await get(
    `${base}/${organizationId}/listings/${listingId}/applicants${as ? `?as=${as}` : ''}`,
  );
  expect(response.statusCode).toBe(200);
  const body = response.json() as ApplicantBoard;
  expect(applicantBoardSchema.parse(body)).toEqual(body);
  return body;
}
async function detail(organizationId: string, listingId: string, applicantId: string, as?: string) {
  const response = await get(
    `${base}/${organizationId}/listings/${listingId}/applicants/${applicantId}${as ? `?as=${as}` : ''}`,
  );
  expect(response.statusCode).toBe(200);
  const body = response.json() as ApplicantDetail;
  expect(applicantDetailSchema.parse(body)).toEqual(body);
  return body;
}

describe('GET …/listings/:listingId/applicants', () => {
  it('lists applicants in the numbers the workspace dashboard shows, for every listing', async () => {
    app = await createTestApp();
    for (const organizationId of ['org-harbor-lane', 'org-asante-films']) {
      const workspace = (await get(`${base}/${organizationId}?as=owner`)).json() as Workspace;
      for (const listing of workspace.listings) {
        const body = await board(organizationId, listing.id, 'owner');
        expect(applicantNumbers(body.applicants), listing.id).toEqual(listing.applicants);
        expect(body.listing).toMatchObject({ id: listing.id, state: listing.state });
        expect(new Set(body.applicants.map((a) => a.id)).size).toBe(body.applicants.length);
        expect(new Set(body.applicants.map((a) => a.name)).size).toBe(body.applicants.length);
      }
    }
  });

  it('newest first, with nobody on a listing that was never published', async () => {
    app = await createTestApp();
    const body = await board('org-harbor-lane', 'opp-salt-road-mara');
    const times = body.applicants.map((a) => a.appliedAt);
    expect(times).toEqual([...times].sort().reverse());
    expect((await board('org-harbor-lane', 'lst-harbor-series-three')).applicants).toEqual([]);
  });

  it('links only applicants who have a public profile', async () => {
    app = await createTestApp();
    const body = await board('org-harbor-lane', 'opp-salt-road-mara');
    const linked = body.applicants.filter((a) => a.profileId !== null);
    expect(linked.length).toBeGreaterThan(0);
    for (const applicant of linked) {
      const person = DEMO_PEOPLE.find((candidate) => candidate.id === applicant.profileId)!;
      expect(applicant.name).toBe(person.name);
    }
  });

  it.each(seatRoles.map((role) => role.key))(
    'as %s: says which seat it was prepared for',
    async (role) => {
      app = await createTestApp();
      const body = await board('org-harbor-lane', 'opp-ballroom', role);
      expect(body).toMatchObject({ seat: 'admin', viewingAs: role });
      expect(body.permissions).toEqual([...seatRolePermissions[role]]);
    },
  );

  it('gives one answer for no seat, an unknown listing and another organization’s listing', async () => {
    app = await createTestApp();
    const bodies = [];
    for (const path of [
      'org-northlight/listings/opp-northlight-2ad',
      'org-nowhere/listings/opp-salt-road-mara',
      'org-harbor-lane/listings/opp-does-not-exist',
      // A real listing, asked for through an organization that does not own it.
      'org-harbor-lane/listings/opp-asante-two-chairs',
      'org-asante-films/listings/opp-salt-road-mara',
      'org-asante-films/listings/lst-harbor-series-three',
    ]) {
      const response = await get(`${base}/${path}/applicants?as=owner`);
      expect(response.statusCode, path).toBe(404);
      const body = errorResponseSchema.parse(response.json());
      bodies.push({ ...body.error, requestId: '' });
    }
    expect(new Set(bodies.map((body) => JSON.stringify(body))).size).toBe(1);
  });

  it('refuses an unknown seat name and is not there when demonstration content is off', async () => {
    app = await createTestApp();
    const url = `${base}/org-harbor-lane/listings/opp-ballroom/applicants`;
    expect((await get(`${url}?as=superuser`)).statusCode).toBe(400);
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get(url)).statusCode).toBe(404);
    expect((await get(`${url}/apl-1`)).statusCode).toBe(404);
  });
});

describe('GET …/applicants/:applicantId', () => {
  it('shows what was sent to this listing and nothing else of the applicant’s', async () => {
    app = await createTestApp();
    const listing = DEMO_OPPORTUNITIES.find((l) => l.id === 'opp-salt-road-mara')!;
    const summary = (await board('org-harbor-lane', listing.id)).applicants[0]!;
    const body = await detail('org-harbor-lane', listing.id, summary.id);
    expect(body.applicant).toEqual(summary);
    expect(body.materials.map((m) => m.label)).toEqual(listing.materials.map((m) => m.label));
    for (const material of listing.materials.filter((m) => m.required)) {
      expect(body.materials.find((m) => m.label === material.label)!.provided).toBe(true);
    }
    const asked = listing.questions.map((question) => question.label);
    expect(body.answers.every((answer) => asked.includes(answer.question))).toBe(true);
    expect(body.rightsNotice.length).toBeGreaterThan(20);
    // No files, addresses or contact details: reviewers reach people through the platform.
    expect(JSON.stringify(body)).not.toMatch(/@|https?:|\bemail\b|\bphone\b|\burl\b/i);
  });

  it('has team notes that match the count on the board, from people who hold a seat', async () => {
    app = await createTestApp();
    const all = (await board('org-harbor-lane', 'opp-salt-road-mara')).applicants;
    for (const stage of ['new', 'reviewed', 'shortlisted', 'declined'] as const) {
      const summary = all.find((applicant) => applicant.stage === stage)!;
      const body = await detail('org-harbor-lane', 'opp-salt-road-mara', summary.id);
      expect(body.teamNotes).toHaveLength(summary.notes);
      expect(body.teamNotes.length === 0).toBe(stage === 'new');
      for (const note of body.teamNotes) {
        expect(['Ruth Adeyemi', 'Ben Foster', 'Isha Patel']).toContain(note.author);
      }
    }
  });

  it('is "not found" for an unknown applicant, a draft listing and the wrong organization', async () => {
    app = await createTestApp();
    for (const path of [
      'org-harbor-lane/listings/opp-salt-road-mara/applicants/apl-999',
      'org-harbor-lane/listings/lst-harbor-series-three/applicants/apl-1',
      'org-asante-films/listings/opp-salt-road-mara/applicants/apl-1',
      'org-northlight/listings/opp-northlight-2ad/applicants/apl-1',
    ]) {
      expect((await get(`${base}/${path}`)).statusCode, path).toBe(404);
    }
  });
});

describe('the applicant routes change nothing', () => {
  it('have no way to decide, note or message', async () => {
    app = await createTestApp();
    const url = `${base}/org-harbor-lane/listings/opp-salt-road-mara/applicants/apl-1`;
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      expect((await app.inject({ method, url })).statusCode, method).toBe(404);
    }
  });
});
