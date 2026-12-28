// Private preview: with an access token configured, the API answers only requests that carry it.
import { parseApiEnv } from '@film/domain';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers';

const TOKEN = 'preview-token-0123456789abcdef';
const hosted = () =>
  parseApiEnv({
    APP_ENV: 'staging',
    DATABASE_URL: 'postgres://u:p@localhost:5432/db',
    DEMO_CONTENT: 'on',
    PREVIEW_ACCESS_TOKEN: TOKEN,
    LOG_LEVEL: 'silent',
  });

let close: (() => Promise<void>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});
async function start(env = hosted()) {
  const app = await createTestApp({ env });
  close = () => app.close();
  return app;
}

describe('private preview access token', () => {
  it('refuses every content route without the token, with the same answer', async () => {
    const app = await start();
    for (const url of ['/v1/feed', '/v1/discover', '/v1/opportunities', '/v1/nope', '/docs']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(401);
      expect(response.json().error).toMatchObject({
        code: 'UNAUTHENTICATED',
        message: 'This preview is private.',
      });
    }
  });

  it('refuses a wrong token and a token of the wrong length', async () => {
    const app = await start();
    for (const token of [`${TOKEN}x`, TOKEN.slice(1), TOKEN.toUpperCase(), '']) {
      const response = await app.inject({
        method: 'GET',
        url: '/v1/feed',
        headers: { 'x-preview-token': token },
      });
      expect(response.statusCode, token).toBe(401);
    }
  });

  it('serves demonstration content to a request that carries the token', async () => {
    const app = await start();
    const response = await app.inject({
      method: 'GET',
      url: '/v1/feed?limit=1',
      headers: { 'x-preview-token': TOKEN },
    });
    expect(response.statusCode).toBe(200);
  });

  it('keeps /health open, and it carries no content', async () => {
    const app = await start();
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('keeps every admin route closed on a hosted preview, token or not', async () => {
    const app = await start();
    const response = await app.inject({
      method: 'GET',
      url: '/admin/v1/overview',
      headers: { 'x-preview-token': TOKEN, 'x-preview-staff-role': 'owner' },
    });
    expect(response.statusCode).toBe(401);
  });

  it('does nothing when no token is configured', async () => {
    const app = await start(
      parseApiEnv({
        APP_ENV: 'test',
        DATABASE_URL: 'postgres://u:p@localhost:5432/db',
        LOG_LEVEL: 'silent',
      }),
    );
    expect((await app.inject({ method: 'GET', url: '/v1/feed?limit=1' })).statusCode).toBe(200);
  });
});
