import { describe, expect, it } from 'vitest';
import { adminApi, createApiClient } from './index';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const error = (code: string, status: number) =>
  json({ error: { code, message: 'x', requestId: 'r' } }, status);

describe('adminApi', () => {
  it('sends the configured headers and returns data', async () => {
    const client = createApiClient('http://api.test', {
      headers: { 'x-admin-preview-role': 'owner' },
      fetch: async (request: Request) => {
        expect(new URL(request.url).pathname).toBe('/admin/v1/me');
        expect(request.headers.get('x-admin-preview-role')).toBe('owner');
        return json({ id: 's', name: 'S', role: 'owner', permissions: [], preview: true });
      },
    });
    expect(await adminApi(client).me()).toMatchObject({ ok: true, data: { role: 'owner' } });
  });

  it.each([
    [400, 'invalid'],
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [409, 'conflict'],
    [503, 'unavailable'],
    [500, 'unavailable'],
  ] as const)('maps HTTP %i to "%s"', async (status, reason) => {
    const client = createApiClient('http://api.test', { fetch: async () => error('X', status) });
    expect(await adminApi(client).overview()).toEqual({ ok: false, reason });
  });

  it('a network failure is "unavailable", never a throw', async () => {
    const client = createApiClient('http://api.test', {
      fetch: async () => {
        throw new TypeError('offline');
      },
    });
    expect(await adminApi(client).auditLog()).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('posts a decision with its reason to the case', async () => {
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        expect(request.method).toBe('POST');
        expect(new URL(request.url).pathname).toBe('/admin/v1/verification-cases/vc-1/decision');
        expect(await request.json()).toEqual({
          decision: 'deny',
          reason: 'Domain does not match.',
        });
        return json({ id: 'vc-1', status: 'denied' });
      },
    });
    expect(
      await adminApi(client).decideVerification('vc-1', {
        decision: 'deny',
        reason: 'Domain does not match.',
      }),
    ).toMatchObject({
      ok: true,
    });
  });

  it('reads both queues and posts listing and report decisions to the right case', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const path = new URL(request.url).pathname;
        seen.push(`${request.method} ${path}`);
        if (request.method === 'POST') {
          const body = (await request.json()) as { decision: string };
          return json({ id: path.split('/')[4], status: body.decision });
        }
        return json({ items: [], targetHours: 24, demo: true });
      },
    });
    const api = adminApi(client);
    expect(await api.listingReviews()).toMatchObject({ ok: true, data: { items: [] } });
    expect(await api.contentReports()).toMatchObject({ ok: true });
    expect(
      await api.decideListingReview('lr-1', {
        decision: 'request_changes',
        reason: 'State the day rate.',
      }),
    ).toMatchObject({ ok: true, data: { id: 'lr-1', status: 'request_changes' } });
    expect(
      await api.decideContentReport('rp-1', { decision: 'remove', reason: 'Asks for a fee.' }),
    ).toMatchObject({ ok: true, data: { id: 'rp-1' } });
    expect(seen).toEqual([
      'GET /admin/v1/listing-reviews',
      'GET /admin/v1/content-reports',
      'POST /admin/v1/listing-reviews/lr-1/decision',
      'POST /admin/v1/content-reports/rp-1/decision',
    ]);
  });

  it('passes on why the API refused, when it says', async () => {
    const refusal = (details?: object) =>
      createApiClient('http://api.test', {
        fetch: async () =>
          json({ error: { code: 'CONFLICT', message: 'x', requestId: 'r', details } }, 409),
      });
    const body = { decision: 'approve', reason: 'Pay and dates are clear.' } as const;
    expect(
      await adminApi(refusal({ status: 'organization_unverified' })).decideListingReview(
        'lr-1',
        body,
      ),
    ).toEqual({ ok: false, reason: 'conflict', detail: 'organization_unverified' });
    expect(await adminApi(refusal()).decideListingReview('lr-1', body)).toEqual({
      ok: false,
      reason: 'conflict',
    });
  });
});
