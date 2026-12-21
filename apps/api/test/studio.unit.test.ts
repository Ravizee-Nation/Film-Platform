// Creator Studio sample (slice 5).
import {
  checkStudio,
  errorResponseSchema,
  publicProfileOf,
  studioDraftSchema,
  type PersonProfile,
  type StudioDraft,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STUDIO, SAMPLE_STUDIO_PERSON_ID } from '../src/demo/studio';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

describe('GET /v1/studio/sample', () => {
  it('serves a complete, valid studio that is marked as a sample', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/v1/studio/sample' });
    expect(response.statusCode).toBe(200);
    const body = response.json() as StudioDraft;
    expect(studioDraftSchema.parse(body)).toEqual(body);
    expect(body.sample).toBe(true);
    expect(checkStudio(body)).toMatchObject({ percent: 100, ready: true });
  });

  it('needs no sign-in and is the same for everyone', async () => {
    app = await createTestApp();
    const plain = await app.inject({ method: 'GET', url: '/v1/studio/sample' });
    const withCookie = await app.inject({
      method: 'GET',
      url: '/v1/studio/sample',
      headers: { cookie: 'session=anything', 'x-staff-role': 'agency_owner' },
    });
    expect(withCookie.json()).toEqual(plain.json());
  });

  it.each(['staging', 'local'] as const)(
    'does not exist when demonstration content is off (%s)',
    async (APP_ENV) => {
      app = await createTestApp({ env: { APP_ENV, DEMO_CONTENT: 'off', ADMIN_PREVIEW: 'off' } });
      const response = await app.inject({ method: 'GET', url: '/v1/studio/sample' });
      expect(response.statusCode).toBe(404);
      expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
    },
  );
});

describe('the sample studio and the public profile describe one person', () => {
  it('what a visitor would receive from the studio is exactly the public profile', async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: `/v1/people/${SAMPLE_STUDIO_PERSON_ID}`,
    });
    const served = response.json() as PersonProfile;
    const derived = publicProfileOf(DEMO_STUDIO, SAMPLE_STUDIO_PERSON_ID)!;
    const byYear = (profile: PersonProfile) =>
      [...profile.credits].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
    expect({ ...derived, credits: byYear(derived) }).toEqual({
      ...served,
      credits: byYear(served),
    });
  });

  it('shows every visibility level, with written works never public', () => {
    const levels = new Set(DEMO_STUDIO.portfolio.map((item) => item.visibility));
    expect(levels).toEqual(new Set(['public', 'members', 'on_request', 'private']));
    expect(DEMO_STUDIO.works.length).toBeGreaterThan(0);
    expect(DEMO_STUDIO.works.some((work) => (work.visibility as string) === 'public')).toBe(false);
  });

  it('the public profile never carries private items or written works', async () => {
    app = await createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: `/v1/people/${SAMPLE_STUDIO_PERSON_ID}`,
    });
    for (const item of DEMO_STUDIO.portfolio.filter((entry) => entry.visibility !== 'public')) {
      expect(response.body).not.toContain(item.title);
    }
    for (const work of DEMO_STUDIO.works) expect(response.body).not.toContain(work.logline);
  });
});
