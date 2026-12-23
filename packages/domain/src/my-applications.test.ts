import { describe, expect, it } from 'vitest';
import {
  SAVED_LISTINGS_MAX,
  canWithdrawApplication,
  filterMyApplications,
  isMyApplicationFilter,
  myApplicationCounts,
  myApplicationStatusLabels,
  myApplicationStatusMeaning,
  myApplicationStatuses,
  parseSavedListings,
  toggleSavedListing,
} from './my-applications';
import { applicantStageLabels } from './applicants';

const items = myApplicationStatuses.map((status) => ({ status }));

describe('my applications', () => {
  it('every status has a label and a plain meaning', () => {
    for (const status of myApplicationStatuses) {
      expect(myApplicationStatusLabels[status]).toBeTruthy();
      expect(myApplicationStatusMeaning[status]).toMatch(/\.$/);
    }
  });

  it("never shows the member the reviewing team's own words", () => {
    const internal = Object.values(applicantStageLabels);
    expect(
      Object.values(myApplicationStatusLabels).filter((label) => internal.includes(label)),
    ).toEqual(['Shortlisted']);
    expect(Object.values(myApplicationStatusLabels)).not.toContain('Not progressing');
  });

  it('only an open application can be withdrawn', () => {
    expect(myApplicationStatuses.filter(canWithdrawApplication)).toEqual([
      'sent',
      'in_review',
      'shortlisted',
    ]);
  });

  it('filters and counts agree', () => {
    expect(myApplicationCounts(items)).toEqual({ all: 5, open: 3, closed: 2 });
    expect(filterMyApplications(items, 'open').map((item) => item.status)).toEqual([
      'sent',
      'in_review',
      'shortlisted',
    ]);
    expect(filterMyApplications(items, 'closed').map((item) => item.status)).toEqual([
      'not_selected',
      'withdrawn',
    ]);
    expect(filterMyApplications(items, 'all')).toHaveLength(5);
    expect(isMyApplicationFilter('open')).toBe(true);
    expect(isMyApplicationFilter('declined')).toBe(false);
    expect(isMyApplicationFilter(undefined)).toBe(false);
  });
});

describe('saved listings', () => {
  it('saves to the front and removes on a second press', () => {
    expect(toggleSavedListing([], 'a')).toEqual(['a']);
    expect(toggleSavedListing(['a'], 'b')).toEqual(['b', 'a']);
    expect(toggleSavedListing(['b', 'a'], 'a')).toEqual(['b']);
  });

  it('keeps at most the limit, dropping the oldest', () => {
    const full = Array.from({ length: SAVED_LISTINGS_MAX }, (_unused, index) => `l${index}`);
    const next = toggleSavedListing(full, 'new');
    expect(next).toHaveLength(SAVED_LISTINGS_MAX);
    expect(next[0]).toBe('new');
    expect(next).not.toContain(`l${SAVED_LISTINGS_MAX - 1}`);
  });

  it('ignores a broken stored value and removes duplicates', () => {
    expect(parseSavedListings(null)).toEqual([]);
    expect(parseSavedListings('opp-1')).toEqual([]);
    expect(parseSavedListings([1, 2])).toEqual([]);
    expect(parseSavedListings(['a', 'b', 'a'])).toEqual(['a', 'b']);
  });
});
