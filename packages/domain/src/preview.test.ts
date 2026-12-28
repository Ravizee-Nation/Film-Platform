import { describe, expect, it } from 'vitest';
import { parseApiEnv } from './env';
import { basicAuthPassword, constantTimeEqual, passwordAccepted, previewGate } from './preview';

const basic = (user: string, password: string) =>
  `Basic ${Buffer.from(`${user}:${password}`, 'utf8').toString('base64')}`;
const PASSWORD = 'a-long-preview-password';

describe('private preview gate', () => {
  it('is open only when nothing is configured', () => {
    expect(previewGate({})).toEqual({ state: 'open' });
    expect(previewGate({ password: '', token: '' })).toEqual({ state: 'open' });
  });

  it('fails closed when half-configured or the password is short', () => {
    expect(previewGate({ token: 'x'.repeat(24) }).state).toBe('misconfigured');
    expect(previewGate({ password: 'short' }).state).toBe('misconfigured');
    expect(previewGate({ password: PASSWORD }).state).toBe('gated');
  });

  it('accepts the right password with any user name, and nothing else', () => {
    const gate = previewGate({ password: PASSWORD });
    if (gate.state !== 'gated') throw new Error('expected a gate');
    expect(passwordAccepted(gate, basic('owner', PASSWORD))).toBe(true);
    expect(passwordAccepted(gate, basic('', PASSWORD))).toBe(true);
    expect(passwordAccepted(gate, basic('owner', `${PASSWORD}x`))).toBe(false);
    expect(passwordAccepted(gate, basic('owner', PASSWORD.slice(1)))).toBe(false);
    expect(passwordAccepted(gate, basic(PASSWORD, ''))).toBe(false);
    expect(passwordAccepted(gate, `Bearer ${PASSWORD}`)).toBe(false);
    expect(passwordAccepted(gate, PASSWORD)).toBe(false);
    expect(passwordAccepted(gate, null)).toBe(false);
  });

  it('reads a password that contains colons and non-ASCII letters', () => {
    expect(basicAuthPassword(basic('owner', 'a:b:c'))).toBe('a:b:c');
    expect(basicAuthPassword(basic('owner', 'pässwörd'))).toBe('pässwörd');
    expect(basicAuthPassword('Basic !!!')).toBeNull();
    expect(basicAuthPassword(`Basic ${Buffer.from('nocolon').toString('base64')}`)).toBeNull();
  });

  it('compares without stopping early', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
    expect(constantTimeEqual('', '')).toBe(true);
  });
});

describe('API environment for a hosted preview', () => {
  const hosted = { APP_ENV: 'staging', DATABASE_URL: 'postgres://u:p@localhost:5432/db' };
  const issues = (source: Record<string, string>) => {
    try {
      parseApiEnv(source);
      return '';
    } catch (error) {
      return (error as Error).message;
    }
  };

  it('refuses demonstration content outside local and test without an access token', () => {
    expect(issues({ ...hosted, DEMO_CONTENT: 'on' })).toContain('PREVIEW_ACCESS_TOKEN');
    expect(issues({ ...hosted, DEMO_CONTENT: 'on', PREVIEW_ACCESS_TOKEN: 'short' })).toContain(
      'PREVIEW_ACCESS_TOKEN',
    );
    const env = parseApiEnv({
      ...hosted,
      DEMO_CONTENT: 'on',
      PREVIEW_ACCESS_TOKEN: 'x'.repeat(24),
    });
    expect(env).toMatchObject({ DEMO_CONTENT: 'on', ADMIN_PREVIEW: 'off' });
  });

  it('still refuses demonstration content in production, token or not', () => {
    expect(
      issues({
        ...hosted,
        APP_ENV: 'production',
        DEMO_CONTENT: 'on',
        PREVIEW_ACCESS_TOKEN: 'x'.repeat(24),
      }),
    ).toContain('must be off in production');
  });

  it('still refuses the admin preview on a hosted copy', () => {
    expect(
      issues({ ...hosted, ADMIN_PREVIEW: 'on', PREVIEW_ACCESS_TOKEN: 'x'.repeat(24) }),
    ).toContain('ADMIN_PREVIEW');
  });

  it('needs no token locally', () => {
    expect(parseApiEnv({ ...hosted, APP_ENV: 'local' }).PREVIEW_ACCESS_TOKEN).toBeUndefined();
  });
});
