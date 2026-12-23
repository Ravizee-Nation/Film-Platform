import { describe, expect, it } from 'vitest';
import { shortlistsByProfile, talentRuling } from './shortlists';
import { seatCan, sectionsFor } from './workspace';

describe('shortlists', () => {
  it('maps each public profile to the lists it is on', () => {
    const map = shortlistsByProfile([
      { name: 'Lead role', profileIds: ['mem-a', 'mem-b'] },
      { name: 'New voices', profileIds: ['mem-b'] },
      { name: 'Empty', profileIds: [] },
    ]);
    expect(map.get('mem-a')).toEqual(['Lead role']);
    expect(map.get('mem-b')).toEqual(['Lead role', 'New voices']);
    expect(map.has('mem-c')).toBe(false);
  });
});

describe('talent search by seat', () => {
  it('is for owners, admins and recruiters; reviewers are told who can', () => {
    for (const role of ['owner', 'admin', 'recruiter'] as const) {
      expect(seatCan(role, 'talent.search')).toBe(true);
      expect(talentRuling(role)).toMatchObject({ canSearch: true });
    }
    expect(talentRuling('reviewer')).toMatchObject({ canSearch: false });
    expect(talentRuling('reviewer').note).toContain('A Recruiter, Admin or Owner');
  });

  it('every seat sees shortlists; only seats that may search see talent search', () => {
    const keys = (role: Parameters<typeof sectionsFor>[0]) => sectionsFor(role).map((s) => s.key);
    expect(keys('reviewer')).toEqual(['dashboard', 'listings', 'shortlists', 'profile']);
    expect(keys('recruiter')).toEqual([
      'dashboard',
      'listings',
      'shortlists',
      'talent',
      'inbox',
      'profile',
    ]);
    expect(keys('owner')).toEqual([
      'dashboard',
      'listings',
      'shortlists',
      'talent',
      'inbox',
      'reports',
      'profile',
      'verification',
      'team',
      'plan',
    ]);
  });
});

describe('seat wording', () => {
  it('names a seat with the right article', () => {
    expect(talentRuling('admin').note).toMatch(/^An Admin seat may search/);
    expect(talentRuling('owner').note).toMatch(/^An Owner seat may search/);
    expect(talentRuling('recruiter').note).toMatch(/^A Recruiter seat may search/);
    expect(talentRuling('reviewer').note).toMatch(/^A Reviewer seat does not include/);
  });
});
