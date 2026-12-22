import { describe, expect, it } from 'vitest';
import {
  approvalBlocker,
  byLongestWaiting,
  contentReportSchema,
  listingDecisionSchema,
  listingDecisions,
  listingReviewStatusLabels,
  listingStatusAfter,
  reportCategoryLabel,
  reportDecisionSchema,
  reportDecisions,
  reportStatusAfter,
  reportSubjectLabel,
  waitingAgainstTarget,
} from './moderation';
import { staffCan, staffRoles } from './staff';

describe('listing review rules', () => {
  it('each decision leads to exactly one status, and every status has a label', () => {
    expect(listingDecisions.map((item) => [item.key, listingStatusAfter(item.key)])).toEqual([
      ['approve', 'approved'],
      ['request_changes', 'changes_requested'],
      ['reject', 'rejected'],
    ]);
    for (const item of listingDecisions)
      expect(listingReviewStatusLabels[item.status]).toBeTruthy();
  });

  it('a decision needs a known choice and a real reason', () => {
    const reason = 'Pay and dates are clear.';
    expect(listingDecisionSchema.safeParse({ decision: 'approve', reason }).success).toBe(true);
    expect(listingDecisionSchema.parse({ decision: 'reject', reason: `  ${reason} ` }).reason).toBe(
      reason,
    );
    for (const bad of [
      { decision: 'approve' },
      { decision: 'approve', reason: 'ok' },
      { decision: 'approve', reason: '            ' },
      { decision: 'publish', reason },
      { decision: 'approve', reason: 'x'.repeat(501) },
    ])
      expect(listingDecisionSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
  });

  it('a listing from an unverified organization cannot be approved', () => {
    expect(
      approvalBlocker({ organization: { id: 'o', name: 'Harbor', verified: true } }),
    ).toBeNull();
    expect(
      approvalBlocker({ organization: { id: 'o', name: 'Asante Films', verified: false } }),
    ).toMatch(/Asante Films is not verified yet/);
  });

  it('only roles holding listings.review may work the queue', () => {
    expect(
      staffRoles.map((role) => role.key).filter((role) => staffCan(role, 'listings.review')),
    ).toEqual(['owner', 'administrator', 'verification_officer', 'moderator']);
  });
});

describe('content report rules', () => {
  it('each decision leads to exactly one status', () => {
    expect(reportDecisions.map((item) => [item.key, reportStatusAfter(item.key)])).toEqual([
      ['dismiss', 'dismissed'],
      ['remove', 'removed'],
    ]);
  });

  it('a decision needs a known choice and a real reason', () => {
    const reason = 'Asks applicants for a fee.';
    expect(reportDecisionSchema.safeParse({ decision: 'remove', reason }).success).toBe(true);
    for (const bad of [
      { decision: 'remove', reason: 'bad' },
      { decision: 'ban', reason },
    ])
      expect(reportDecisionSchema.safeParse(bad).success).toBe(false);
  });

  it('a report carries a count of reporters, never who they are', () => {
    expect(Object.keys(contentReportSchema.shape)).not.toContain('reporter');
    expect(Object.keys(contentReportSchema.shape)).not.toContain('reporters');
    expect(contentReportSchema.shape.reportCount.safeParse(0).success).toBe(false);
  });

  it('labels categories and subject types in plain words', () => {
    expect(reportCategoryLabel('scam')).toBe('Scam or request for money');
    expect(reportSubjectLabel('message')).toBe('Message');
  });

  it('only roles holding reports.review may work the queue', () => {
    expect(
      staffRoles.map((role) => role.key).filter((role) => staffCan(role, 'reports.review')),
    ).toEqual(['owner', 'administrator', 'moderator']);
  });
});

describe('queue helpers', () => {
  const now = Date.parse('2026-12-10T12:00:00.000Z');

  it('measures waiting time against the target, never below zero', () => {
    expect(waitingAgainstTarget('2026-12-09T10:00:00.000Z', now, 24)).toEqual({
      hours: 26,
      overTarget: true,
    });
    expect(waitingAgainstTarget('2026-12-10T06:00:00.000Z', now, 24).overTarget).toBe(false);
    expect(waitingAgainstTarget('2026-12-10T13:00:00.000Z', now, 24).hours).toBe(0);
  });

  it('puts waiting cases first, longest-waiting at the top, decided ones after', () => {
    const items = [
      { id: 'decided-old', open: false, at: '2026-12-01T00:00:00.000Z' },
      { id: 'new', open: true, at: '2026-12-10T09:00:00.000Z' },
      { id: 'old', open: true, at: '2026-12-08T09:00:00.000Z' },
    ];
    expect(
      byLongestWaiting(
        items,
        (item) => item.open,
        (item) => item.at,
      ).map((item) => item.id),
    ).toEqual(['old', 'new', 'decided-old']);
    expect(items[0]!.id).toBe('decided-old');
  });
});
