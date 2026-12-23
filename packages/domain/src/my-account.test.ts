import { describe, expect, it } from 'vitest';
import {
  defaultPrivacyPrefs,
  emailHint,
  otherSessions,
  parseStoredPrivacy,
  privacySummary,
} from './my-account';

describe('account overview helpers', () => {
  it('hides all but the first letter of an email address', () => {
    expect(emailHint('lena.park@example.test')).toBe('l•••@example.test');
    expect(emailHint('x@example.test')).toBe('x•••@example.test');
  });

  it('lists other sessions most recently active first, without this one', () => {
    const session = (id: string, lastActiveAt: string, current = false) => ({
      id,
      device: id,
      place: '',
      signedInAt: '2026-12-01T09:00:00.000Z',
      lastActiveAt,
      current,
    });
    expect(
      otherSessions([
        session('a', '2026-12-02T09:00:00.000Z'),
        session('here', '2026-12-23T09:00:00.000Z', true),
        session('b', '2026-12-20T09:00:00.000Z'),
      ]).map((s) => s.id),
    ).toEqual(['b', 'a']);
  });
});

describe('privacy choices', () => {
  it('start cautious: members only, and new people arrive as requests', () => {
    expect(defaultPrivacyPrefs()).toMatchObject({ discoverable: 'members', messages: 'requests' });
  });

  it('fall back to the defaults when stored data is not valid', () => {
    expect(parseStoredPrivacy(null)).toEqual(defaultPrivacyPrefs());
    expect(parseStoredPrivacy({ version: 1, discoverable: 'the world' })).toEqual(
      defaultPrivacyPrefs(),
    );
    const chosen = {
      ...defaultPrivacyPrefs(),
      discoverable: 'nobody' as const,
      showLocation: false,
    };
    expect(parseStoredPrivacy(chosen)).toEqual(chosen);
  });

  it('are summarised in one sentence', () => {
    expect(privacySummary(defaultPrivacyPrefs())).toBe(
      'Only members can find your profile, and new people reach you as a request.',
    );
    expect(
      privacySummary({ ...defaultPrivacyPrefs(), discoverable: 'nobody', messages: 'nobody' }),
    ).toBe('Your profile is left out of search, and nobody can start a new conversation with you.');
  });
});
