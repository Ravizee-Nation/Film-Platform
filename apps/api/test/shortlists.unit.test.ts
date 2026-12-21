// Shortlists sample (slice 10).
import {
  errorResponseSchema,
  seatRoles,
  shortlistDetailSchema,
  shortlistsResponseSchema,
  type ApplicantBoard,
  type ShortlistDetail,
  type Shortlists,
  type Workspace,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_PEOPLE } from '../src/demo/directory';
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
async function lists(organizationId: string, as?: string) {
  const response = await get(`${base}/${organizationId}/shortlists${as ? `?as=${as}` : ''}`);
  expect(response.statusCode).toBe(200);
  const body = response.json() as Shortlists;
  expect(shortlistsResponseSchema.parse(body)).toEqual(body);
  return body;
}
async function list(organizationId: string, id: string, as?: string) {
  const response = await get(`${base}/${organizationId}/shortlists/${id}${as ? `?as=${as}` : ''}`);
  expect(response.statusCode).toBe(200);
  const body = response.json() as ShortlistDetail;
  expect(shortlistDetailSchema.parse(body)).toEqual(body);
  return body;
}

describe('GET …/shortlists', () => {
  it('has one list per listing with shortlisted applicants, in the numbers the dashboard shows', async () => {
    app = await createTestApp();
    for (const organizationId of ['org-harbor-lane', 'org-asante-films']) {
      const workspace = (await get(`${base}/${organizationId}?as=owner`)).json() as Workspace;
      const body = await lists(organizationId, 'owner');
      const expected = workspace.listings
        .filter((listing) => (listing.applicants?.shortlisted ?? 0) > 0)
        .map((listing) => [listing.id, listing.applicants!.shortlisted]);
      const fromListings = body.shortlists.filter((shortlist) => shortlist.kind === 'listing');
      expect(fromListings.map((s) => [s.listing!.id, s.entries]).sort()).toEqual(expected.sort());
    }
  });

  it('keeps a pool gathered from talent search, made only of public profiles', async () => {
    app = await createTestApp();
    const pool = (await lists('org-harbor-lane')).shortlists.find((s) => s.kind === 'pool')!;
    expect(pool).toMatchObject({ name: 'New voices to watch', listing: null, entries: 4 });
    expect(pool.profileIds).toHaveLength(4);
    for (const profileId of pool.profileIds) {
      expect(DEMO_PEOPLE.some((person) => person.id === profileId)).toBe(true);
    }
  });

  it.each(seatRoles.map((role) => role.key))(
    'as %s: every seat may read shortlists',
    async (role) => {
      app = await createTestApp();
      expect(await lists('org-harbor-lane', role)).toMatchObject({
        seat: 'admin',
        viewingAs: role,
      });
    },
  );

  it('shows nothing of another organization, and is not there without a seat or with demonstration content off', async () => {
    app = await createTestApp();
    expect(JSON.stringify(await lists('org-asante-films', 'owner'))).not.toMatch(
      /Harbor|New voices/,
    );
    expect((await get(`${base}/org-northlight/shortlists`)).statusCode).toBe(404);
    expect((await get(`${base}/org-harbor-lane/shortlists?as=superuser`)).statusCode).toBe(400);
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await get(`${base}/org-harbor-lane/shortlists`)).statusCode).toBe(404);
    expect((await get(`${base}/org-harbor-lane/shortlists/sl-harbor-new-voices`)).statusCode).toBe(
      404,
    );
  });
});

describe('GET …/shortlists/:shortlistId', () => {
  it('lists exactly the applicants the review board marks as shortlisted, linked to their applications', async () => {
    app = await createTestApp();
    const listingId = 'opp-salt-road-mara';
    const body = await list('org-harbor-lane', `sl-${listingId}`);
    const board = (
      await get(`${base}/org-harbor-lane/listings/${listingId}/applicants`)
    ).json() as ApplicantBoard;
    const shortlisted = board.applicants.filter((applicant) => applicant.stage === 'shortlisted');
    expect(body.entries.map((entry) => entry.application)).toEqual(
      shortlisted.map((applicant) => ({ listingId, applicantId: applicant.id })),
    );
    expect(body.entries.map((entry) => [entry.name, entry.notes])).toEqual(
      shortlisted.map((applicant) => [applicant.name, applicant.notes]),
    );
    expect(body.shortlist.entries).toBe(body.entries.length);
    for (const entry of body.entries) {
      expect(
        (
          await get(
            `${base}/org-harbor-lane/listings/${listingId}/applicants/${entry.application!.applicantId}`,
          )
        ).statusCode,
      ).toBe(200);
    }
  });

  it('a pool entry is a public profile with no application behind it', async () => {
    app = await createTestApp();
    const body = await list('org-harbor-lane', 'sl-harbor-new-voices');
    for (const entry of body.entries) {
      const person = DEMO_PEOPLE.find((candidate) => candidate.id === entry.profileId)!;
      expect(entry).toMatchObject({ name: person.name, application: null });
      expect(['Ruth Adeyemi', 'Ben Foster']).toContain(entry.addedBy);
    }
    // No contact details: people are reached through the platform.
    expect(JSON.stringify(body)).not.toMatch(/@|https?:|\bemail\b|\bphone\b/i);
  });

  it('gives one answer for an unknown list, no seat and another organization’s list', async () => {
    app = await createTestApp();
    const bodies = [];
    for (const path of [
      'org-harbor-lane/shortlists/sl-nothing',
      'org-northlight/shortlists/sl-harbor-new-voices',
      'org-asante-films/shortlists/sl-harbor-new-voices',
      'org-asante-films/shortlists/sl-opp-salt-road-mara',
    ]) {
      const response = await get(`${base}/${path}?as=owner`);
      expect(response.statusCode, path).toBe(404);
      bodies.push({ ...errorResponseSchema.parse(response.json()).error, requestId: '' });
    }
    expect(new Set(bodies.map((body) => JSON.stringify(body))).size).toBe(1);
  });

  it('cannot be changed', async () => {
    app = await createTestApp();
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      for (const url of [
        `${base}/org-harbor-lane/shortlists`,
        `${base}/org-harbor-lane/shortlists/sl-harbor-new-voices`,
      ]) {
        expect((await app.inject({ method, url })).statusCode, `${method} ${url}`).toBe(404);
      }
    }
  });
});
