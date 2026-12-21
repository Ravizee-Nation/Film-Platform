import { describe, expect, it } from 'vitest';
import {
  applicantFilters,
  applicantNumbers,
  applicantRuling,
  applicantStageCounts,
  applicantStages,
  filterApplicants,
  isApplicantFilter,
} from './applicants';
import { seatRoles } from './workspace';

const applicants = [
  { id: 'a', stage: 'new' as const },
  { id: 'b', stage: 'new' as const },
  { id: 'c', stage: 'shortlisted' as const },
  { id: 'd', stage: 'declined' as const },
];

describe('applicant filters and counts', () => {
  it('has one filter per stage plus "all"', () => {
    expect(applicantFilters.map((f) => f.key)).toEqual(['all', ...applicantStages]);
    expect(isApplicantFilter('shortlisted')).toBe(true);
    expect(isApplicantFilter('hired')).toBe(false);
    expect(isApplicantFilter(undefined)).toBe(false);
  });

  it('filters by stage without changing the list it was given', () => {
    expect(filterApplicants(applicants, 'new').map((a) => a.id)).toEqual(['a', 'b']);
    expect(filterApplicants(applicants, 'reviewed')).toEqual([]);
    expect(filterApplicants(applicants, 'all')).toEqual(applicants);
    expect(filterApplicants(applicants, 'all')).not.toBe(applicants);
  });

  it('counts every stage, and the dashboard numbers come from the same list', () => {
    expect(applicantStageCounts(applicants)).toEqual({
      all: 4,
      new: 2,
      reviewed: 0,
      shortlisted: 1,
      declined: 1,
    });
    expect(applicantNumbers(applicants)).toEqual({ total: 4, unreviewed: 2, shortlisted: 1 });
    expect(applicantNumbers([])).toEqual({ total: 0, unreviewed: 0, shortlisted: 0 });
  });
});

describe('what a seat may do with an application', () => {
  it('lets owners, admins and recruiters decide and message, and reviewers neither', () => {
    const rulings = Object.fromEntries(seatRoles.map((r) => [r.key, applicantRuling(r.key)]));
    for (const role of ['owner', 'admin', 'recruiter']) {
      expect(rulings[role]).toMatchObject({ canDecide: true, canMessage: true });
    }
    expect(rulings.reviewer).toMatchObject({ canDecide: false, canMessage: false });
    expect(rulings.reviewer!.note).toContain('adds notes');
    expect(rulings.recruiter!.note).toContain('A Recruiter seat may shortlist');
  });
});
