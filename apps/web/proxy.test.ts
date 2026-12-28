// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { proxy } from './proxy';

const PASSWORD = 'a-long-preview-password';
const request = (path: string, password?: string) =>
  new NextRequest(`https://preview.example.test${path}`, {
    headers: password
      ? { authorization: `Basic ${Buffer.from(`owner:${password}`).toString('base64')}` }
      : {},
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('private preview gate', () => {
  it('does nothing when no preview is configured', () => {
    const response = proxy(request('/'));
    expect(response.status).toBe(200);
    expect(response.headers.get('x-robots-tag')).toBeNull();
  });

  it('asks for the password on pages, API routes and static files alike', () => {
    vi.stubEnv('PREVIEW_PASSWORD', PASSWORD);
    for (const path of [
      '/',
      '/discover',
      '/api/discover',
      '/_next/static/chunk.js',
      '/robots.txt',
    ]) {
      const response = proxy(request(path));
      expect(response.status, path).toBe(401);
      expect(response.headers.get('www-authenticate')).toContain('Basic realm="Private preview"');
      expect(response.headers.get('x-robots-tag')).toContain('noindex');
    }
  });

  it('refuses a wrong password and lets the right one through, unindexed', () => {
    vi.stubEnv('PREVIEW_PASSWORD', PASSWORD);
    expect(proxy(request('/', 'wrong-password-here')).status).toBe(401);
    const response = proxy(request('/', PASSWORD));
    expect(response.status).toBe(200);
    expect(response.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('refuses everything when half-configured, without saying why to the visitor', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubEnv('PREVIEW_ACCESS_TOKEN', 'x'.repeat(24));
    const response = proxy(request('/', PASSWORD));
    expect(response.status).toBe(503);
    expect(await response.text()).toBe('This preview is not available.');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('PREVIEW_PASSWORD'));

    vi.stubEnv('PREVIEW_PASSWORD', 'short');
    expect(proxy(request('/', 'short')).status).toBe(503);
  });
});
