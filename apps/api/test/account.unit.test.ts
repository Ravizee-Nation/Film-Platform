// Slice 21: a fictional member's account overview for the settings screens.
import { accountOverviewSchema, otherSessions } from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers';

let app: FastifyInstance;
afterEach(async () => app?.close());

describe('GET /v1/account/sample', () => {
  it('describes how the fictional member signs in and where, with one current session', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/v1/account/sample' });
    expect(response.statusCode).toBe(200);
    const account = accountOverviewSchema.parse(response.json());
    expect(account.demo).toBe(true);
    expect(account.viewer.name).toBe('Lena Park');
    expect(account.sessions.filter((session) => session.current)).toHaveLength(1);
    expect(otherSessions(account.sessions).length).toBeGreaterThan(0);
    expect(account.methods.map((method) => method.kind)).toEqual(['password']);
  });

  it('never includes a full address, a password, a token or a network address', async () => {
    app = await createTestApp();
    const raw = (await app.inject({ method: 'GET', url: '/v1/account/sample' })).body;
    expect(raw).toContain('l•••@example.test');
    expect(raw).not.toContain('lena.park@');
    expect(raw).not.toMatch(/"password":|token|secret|cookie|\b\d{1,3}(\.\d{1,3}){3}\b/i);
  });

  it('is the same whoever asks: it reads nothing about the caller', async () => {
    app = await createTestApp();
    const plain = await app.inject({ method: 'GET', url: '/v1/account/sample' });
    const dressed = await app.inject({
      method: 'GET',
      url: '/v1/account/sample',
      headers: { cookie: 'session=abc', authorization: 'Bearer abc', 'x-user-id': 'mem-kofi' },
    });
    const shape = (body: unknown) => {
      const account = accountOverviewSchema.parse(body);
      return [account.viewer, account.emailHint, account.sessions.map((s) => [s.id, s.current])];
    };
    expect(shape(dressed.json())).toEqual(shape(plain.json()));
  });

  it('is a 404 when demonstration content is off, and nothing can be written', async () => {
    app = await createTestApp({ env: { DEMO_CONTENT: 'off' } });
    expect((await app.inject({ method: 'GET', url: '/v1/account/sample' })).statusCode).toBe(404);
    await app.close();
    app = await createTestApp();
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      const response = await app.inject({ method, url: '/v1/account/sample', payload: {} });
      expect([404, 405]).toContain(response.statusCode);
    }
  });
});
