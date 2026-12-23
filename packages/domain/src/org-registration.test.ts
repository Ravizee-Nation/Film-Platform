import { describe, expect, it } from 'vitest';
import {
  checkOrgRegistration,
  emptyOrgRegistration,
  isPublicWebAddress,
  parseStoredOrgRegistration,
} from './org-registration';
import { seatCan, sectionsFor } from './workspace';

const filled = {
  ...emptyOrgRegistration(),
  name: ' Tideline Pictures ',
  location: 'Bristol',
  website: 'https://tideline.example',
  about: 'An independent company making short documentaries.',
  yourRole: 'Producer',
  authorized: true,
};

describe('organization registration', () => {
  it('starts empty, with the authorization never pre-ticked', () => {
    expect(emptyOrgRegistration()).toMatchObject({ name: '', authorized: false });
  });

  it('lists what is missing, in form order', () => {
    const result = checkOrgRegistration(emptyOrgRegistration());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors)).toEqual([
      'name',
      'location',
      'about',
      'yourRole',
      'authorized',
    ]);
  });

  it('accepts a complete draft and trims it', () => {
    const result = checkOrgRegistration(filled);
    expect(result).toMatchObject({ ok: true, value: { name: 'Tideline Pictures' } });
  });

  it('accepts no website, and refuses one that is not a public https address', () => {
    expect(checkOrgRegistration({ ...filled, website: '' }).ok).toBe(true);
    for (const website of [
      'tideline.example',
      'http://tideline.example',
      'javascript:alert(1)',
      'https://user:pass@tideline.example',
      'https://localhost',
    ]) {
      expect(isPublicWebAddress(website), website).toBe(false);
      expect(checkOrgRegistration({ ...filled, website }).ok, website).toBe(false);
    }
  });

  it('starts a new draft when what is stored is not valid', () => {
    expect(parseStoredOrgRegistration({ ...filled, kind: 'Bank' })).toEqual(emptyOrgRegistration());
    expect(parseStoredOrgRegistration(filled)).toEqual(filled);
  });
});

describe('plan and sign-in section', () => {
  it('is for the Owner seat only', () => {
    for (const role of ['admin', 'recruiter', 'reviewer'] as const) {
      expect(seatCan(role, 'plan.manage')).toBe(false);
      expect(sectionsFor(role).map((s) => s.key)).not.toContain('plan');
    }
    expect(
      sectionsFor('owner')
        .map((s) => s.key)
        .at(-1),
    ).toBe('plan');
  });
});
