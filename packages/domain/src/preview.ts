/**
 * Private preview access. A preview is a hosted copy of the demonstration, for the
 * owner only, before real accounts exist. Two shared secrets keep it private:
 *
 * - PREVIEW_PASSWORD: what a person types to open the website (HTTP Basic).
 * - PREVIEW_ACCESS_TOKEN: what the website's server sends to the API, so the API
 *   answers nobody else.
 *
 * This is a gate on a demonstration, not member sign-in. It grants no account and no
 * role, and it must never be the only protection once real data exists.
 */
export const PREVIEW_TOKEN_HEADER = 'x-preview-token';
export const PREVIEW_PASSWORD_MIN = 16;
export const PREVIEW_TOKEN_MIN = 24;
export const PREVIEW_REALM = 'Private preview';

/** Compares in time that depends on the longer length, not on where they differ. */
export function constantTimeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    diff |= (a.charCodeAt(index) || 0) ^ (b.charCodeAt(index) || 0);
  }
  return diff === 0;
}

/** The password from an `Authorization: Basic …` header, or null. Any user name is accepted. */
export function basicAuthPassword(header: string | null | undefined): string | null {
  if (!header) return null;
  const match = /^Basic ([A-Za-z0-9+/]+=*)$/i.exec(header.trim());
  if (!match?.[1]) return null;
  let decoded: string;
  try {
    decoded = new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(atob(match[1]), (char) => char.charCodeAt(0)),
    );
  } catch {
    return null;
  }
  const colon = decoded.indexOf(':');
  return colon === -1 ? null : decoded.slice(colon + 1);
}

export type PreviewGate =
  /** Nothing is configured: local development and tests. */
  | { state: 'open' }
  /** A password is required for every request. */
  | { state: 'gated'; password: string }
  /** Half-configured. Refuse everything, so a missing password cannot open the site. */
  | { state: 'misconfigured'; problem: string };

/** What the website's gate does, from its two settings. Fails closed. */
export function previewGate(settings: { password?: string; token?: string }): PreviewGate {
  const password = settings.password ?? '';
  const token = settings.token ?? '';
  if (!password && !token) return { state: 'open' };
  if (!password) {
    return {
      state: 'misconfigured',
      problem: 'PREVIEW_ACCESS_TOKEN is set without PREVIEW_PASSWORD',
    };
  }
  if (password.length < PREVIEW_PASSWORD_MIN) {
    return {
      state: 'misconfigured',
      problem: `PREVIEW_PASSWORD must be at least ${PREVIEW_PASSWORD_MIN} characters`,
    };
  }
  return { state: 'gated', password };
}

export const passwordAccepted = (
  gate: Extract<PreviewGate, { state: 'gated' }>,
  header: string | null,
) => {
  const given = basicAuthPassword(header);
  return given !== null && constantTimeEqual(given, gate.password);
};
