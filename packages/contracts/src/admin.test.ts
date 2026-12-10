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
});
