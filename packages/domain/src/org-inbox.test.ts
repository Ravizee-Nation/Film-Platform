import { describe, expect, it } from 'vitest';
import {
  filterThreads,
  inboxRuling,
  isThreadFilter,
  threadCounts,
  threadFilters,
  type ThreadStatus,
} from './org-inbox';
import { listingFigures, lookedAtShare, reportRuling, reportTotals } from './reports';
import { sectionsFor } from './workspace';

const thread = (id: string, status: ThreadStatus, hour: number) => ({
  id,
  status,
  lastMessageAt: `2026-12-20T${String(hour).padStart(2, '0')}:00:00.000Z`,
});

describe('organization inbox', () => {
  const threads = [
    thread('a', 'waiting', 15),
    thread('b', 'needs_reply', 9),
    thread('c', 'closed', 12),
    thread('d', 'needs_reply', 11),
    thread('e', 'request_pending', 16),
  ];

  it('puts conversations that need a reply first, then the newest', () => {
    expect(filterThreads(threads, 'all').map((t) => t.id)).toEqual(['d', 'b', 'e', 'a', 'c']);
    expect(filterThreads(threads, 'needs_reply').map((t) => t.id)).toEqual(['d', 'b']);
    expect(filterThreads(threads, 'request_pending').map((t) => t.id)).toEqual(['e']);
    expect(threads[0]!.id).toBe('a');
  });

  it('counts every filter, and the counts add up', () => {
    const counts = threadCounts(threads);
    expect(counts).toEqual({ all: 5, needs_reply: 2, waiting: 1, request_pending: 1, closed: 1 });
    for (const filter of threadFilters) {
      expect(filterThreads(threads, filter.key)).toHaveLength(counts[filter.key]);
    }
    expect(isThreadFilter('closed')).toBe(true);
    expect(isThreadFilter('archived')).toBe(false);
    expect(isThreadFilter(undefined)).toBe(false);
  });

  it('is for seats that may contact candidates; a Reviewer does not read it', () => {
    for (const role of ['owner', 'admin', 'recruiter'] as const) {
      expect(inboxRuling(role).canRead).toBe(true);
      expect(sectionsFor(role).map((s) => s.key)).toContain('inbox');
    }
    expect(inboxRuling('reviewer').canRead).toBe(false);
    expect(inboxRuling('reviewer').note).toMatch(/^A Reviewer seat does not include/);
    expect(inboxRuling('admin').note).toMatch(/^An Admin seat reads every conversation/);
    expect(sectionsFor('reviewer').map((s) => s.key)).not.toContain('inbox');
  });
});

describe('reports', () => {
  const stages = (n: number, r: number, s: number, d: number) => [
    ...Array.from({ length: n }, () => ({ stage: 'new' as const })),
    ...Array.from({ length: r }, () => ({ stage: 'reviewed' as const })),
    ...Array.from({ length: s }, () => ({ stage: 'shortlisted' as const })),
    ...Array.from({ length: d }, () => ({ stage: 'declined' as const })),
  ];

  it('counts a listing from its applicants, and every applicant is counted once', () => {
    const row = listingFigures(stages(9, 7, 4, 4));
    expect(row).toEqual({
      applications: 24,
      awaiting: 9,
      reviewed: 7,
      shortlisted: 4,
      declined: 4,
    });
    expect(row.awaiting + row.reviewed + row.shortlisted + row.declined).toBe(row.applications);
    expect(listingFigures([])).toEqual({
      applications: 0,
      awaiting: 0,
      reviewed: 0,
      shortlisted: 0,
      declined: 0,
    });
  });

  it('totals are the sum of the listings', () => {
    const rows = [listingFigures(stages(9, 7, 4, 4)), listingFigures(stages(0, 10, 5, 6))];
    expect(reportTotals(rows)).toEqual({
      listings: 2,
      applications: 45,
      awaiting: 9,
      reviewed: 17,
      shortlisted: 9,
      declined: 10,
    });
    expect(reportTotals([])).toMatchObject({ listings: 0, applications: 0 });
  });

  it('gives the share looked at as a whole percentage, and none when nobody applied', () => {
    expect(lookedAtShare({ applications: 24, awaiting: 9 })).toBe(63);
    expect(lookedAtShare({ applications: 3, awaiting: 0 })).toBe(100);
    expect(lookedAtShare({ applications: 0, awaiting: 0 })).toBeNull();
  });

  it('is for Admin and Owner seats only', () => {
    expect(reportRuling('owner').canRead).toBe(true);
    expect(reportRuling('admin').canRead).toBe(true);
    expect(reportRuling('recruiter').canRead).toBe(false);
    expect(reportRuling('reviewer').canRead).toBe(false);
    expect(sectionsFor('recruiter').map((s) => s.key)).not.toContain('reports');
    expect(sectionsFor('admin').map((s) => s.key)).toContain('reports');
    expect(reportRuling('admin').note).toContain('never name an applicant');
  });
});
