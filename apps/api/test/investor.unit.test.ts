// Slice 24: the investor and project-partnership demonstration.
import {
  INVESTMENT_OFFER_PATTERN,
  investorOverviewSchema,
  investorProjectSchema,
  pitchRequestsSchema,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { demoInvestorProject } from '../src/demo/investor';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

const urls = [
  '/v1/investor/sample',
  '/v1/investor/sample/projects/proj-crossing',
  '/v1/investor/sample/projects/proj-salt-road',
  '/v1/investor/sample/projects/proj-two-chairs',
  '/v1/investor/sample/projects/proj-late-shift',
  '/v1/studio/sample/pitch-requests',
];

/** Every string value in a payload, without the keys. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

describe('investor demonstration', () => {
  it('no payload carries an amount, a term or offer language', async () => {
    app = await createTestApp();
    for (const url of urls) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(200);
      for (const text of strings(response.json())) {
        expect(text, `${url}: ${text}`).not.toMatch(INVESTMENT_OFFER_PATTERN);
      }
    }
  });

  it('the overview lists only projects opened to partners, each with where access stands', async () => {
    app = await createTestApp();
    const overview = investorOverviewSchema.parse(
      (await app.inject({ method: 'GET', url: '/v1/investor/sample' })).json(),
    );
    expect(overview.status.state).toBe('approved');
    expect(overview.projects.map((p) => [p.id, p.access.state])).toEqual([
      ['proj-crossing', 'granted'],
      ['proj-salt-road', 'requested'],
      ['proj-two-chairs', 'none'],
      ['proj-late-shift', 'declined'],
    ]);
    for (const project of overview.projects) expect(project.openTo.length).toBeGreaterThan(0);
    // Each request and introduction refers to a listed project.
    const ids = new Set(overview.projects.map((p) => p.id));
    for (const item of [...overview.requests, ...overview.introductions]) {
      expect(ids.has(item.projectId)).toBe(true);
    }
  });

  it('the document room is sent only where access is granted', async () => {
    app = await createTestApp();
    const get = async (id: string) =>
      investorProjectSchema.parse(
        (await app.inject({ method: 'GET', url: `/v1/investor/sample/projects/${id}` })).json(),
      );
    const granted = await get('proj-crossing');
    expect(granted.room?.documents.map((d) => d.label)).toContain('Pilot script');
    for (const id of ['proj-salt-road', 'proj-two-chairs', 'proj-late-shift']) {
      const raw = (await app.inject({ method: 'GET', url: `/v1/investor/sample/projects/${id}` }))
        .body;
      expect((await get(id)).room, id).toBeNull();
      // Not masked: no document name, kind or count is in the response at all.
      expect(raw, id).not.toMatch(/pitch deck|doc-|pages|Schedule/i);
    }
  });

  it('the sample grant always ends three weeks after the day it is read', () => {
    for (const [now, ends] of [
      ['2026-12-23T12:00:00.000Z', '2027-01-13'],
      ['2027-02-01T12:00:00.000Z', '2027-02-22'],
    ] as const) {
      const project = demoInvestorProject('proj-crossing', new Date(now))!;
      expect(project.project.access.expiresOn).toBe(ends);
      expect(project.room).not.toBeNull();
    }
  });

  it('a project not opened to partners, or unknown, is the same 404', async () => {
    app = await createTestApp();
    const closed = await app.inject({
      method: 'GET',
      url: '/v1/investor/sample/projects/proj-gold-thread',
    });
    const unknown = await app.inject({ method: 'GET', url: '/v1/investor/sample/projects/nope' });
    expect(closed.statusCode).toBe(404);
    expect(unknown.statusCode).toBe(404);
    expect(closed.json().error.message).toBe(unknown.json().error.message);
  });

  it('the owner sees who asked, and every requester was approved by the agency first', async () => {
    app = await createTestApp();
    const page = pitchRequestsSchema.parse(
      (await app.inject({ method: 'GET', url: '/v1/studio/sample/pitch-requests' })).json(),
    );
    expect(page.requests.map((r) => r.status)).toEqual(['granted', 'requested', 'declined']);
    expect(page.requests.every((r) => r.from.agencyApproved)).toBe(true);
  });

  it('nothing can be written, and everything is a 404 when demonstration content is off', async () => {
    app = await createTestApp();
    for (const url of urls) {
      for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
        const response = await app.inject({ method, url, payload: {} });
        expect([404, 405], `${method} ${url}`).toContain(response.statusCode);
      }
    }
    await app.close();
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    for (const url of urls) {
      expect((await app.inject({ method: 'GET', url })).statusCode, url).toBe(404);
    }
  });
});
