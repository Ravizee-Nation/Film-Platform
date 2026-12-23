import { describe, expect, it } from 'vitest';
import { insightValue, withholdSmall } from './admin-insight';
import {
  announcementDraftSchema,
  announcementNext,
  byNewestAnnouncement,
  type Announcement,
} from './announcements';
import { rolePermissions } from './staff';
import {
  profileReviewDecisionSchema,
  staffCaseOutcome,
  staffCaseStatusLabel,
  staffCaseTone,
  staffQueues,
  supportDecisionSchema,
} from './staff-queues';

describe('staff queues', () => {
  it('every decision leads to a status with a label and a tone', () => {
    for (const queue of ['profiles', 'support'] as const) {
      for (const decision of staffQueues[queue].decisions) {
        expect(staffCaseOutcome(queue, decision.key)?.status).toBe(decision.status);
        expect(staffCaseStatusLabel(decision.status)).not.toBe(decision.status);
        expect(staffCaseTone(queue, decision.status)).toBe(decision.tone);
      }
    }
    expect(staffCaseOutcome('support', 'hide')).toBeUndefined();
    expect(staffCaseStatusLabel('open')).toBe('Waiting');
  });

  it('each queue accepts only its own decisions, with a reason', () => {
    const reason = 'Credits could not be confirmed.';
    expect(profileReviewDecisionSchema.safeParse({ decision: 'hide', reason }).success).toBe(true);
    expect(profileReviewDecisionSchema.safeParse({ decision: 'resolve', reason }).success).toBe(
      false,
    );
    expect(supportDecisionSchema.safeParse({ decision: 'escalate', reason }).success).toBe(true);
    expect(supportDecisionSchema.safeParse({ decision: 'escalate', reason: 'no' }).success).toBe(
      false,
    );
  });

  it('the queues use permissions that the roles really hold', () => {
    expect(rolePermissions.moderator).toContain(staffQueues.profiles.permission);
    expect(rolePermissions.support_agent).toContain(staffQueues.support.permission);
    expect(rolePermissions.support_agent).not.toContain(staffQueues.profiles.permission);
  });
});

describe('announcements', () => {
  it('a draft needs a real title, body and a known audience', () => {
    const draft = {
      title: 'New safety guidance',
      body: 'Never pay to audition. Report any request for money.',
      audience: 'everyone',
    };
    expect(announcementDraftSchema.safeParse(draft).success).toBe(true);
    expect(announcementDraftSchema.safeParse({ ...draft, title: 'Hi' }).success).toBe(false);
    expect(announcementDraftSchema.safeParse({ ...draft, body: 'Too short.' }).success).toBe(false);
    expect(announcementDraftSchema.safeParse({ ...draft, audience: 'investors' }).success).toBe(
      false,
    );
  });

  it('a draft can be published, a published one withdrawn, and a withdrawn one is final', () => {
    expect(announcementNext('draft')).toBe('publish');
    expect(announcementNext('published')).toBe('withdraw');
    expect(announcementNext('withdrawn')).toBeNull();
  });

  it('orders by publication, or else by when it was written', () => {
    const item = (id: string, createdAt: string, publishedAt?: string) =>
      ({ id, createdAt, publishedAt }) as Announcement;
    expect(
      byNewestAnnouncement([
        item('old', '2026-12-01T10:00:00.000Z', '2026-12-02T10:00:00.000Z'),
        item('draft', '2026-12-10T10:00:00.000Z'),
        item('new', '2026-12-03T10:00:00.000Z', '2026-12-12T10:00:00.000Z'),
      ]).map((entry) => entry.id),
    ).toEqual(['new', 'draft', 'old']);
  });
});

describe('insights', () => {
  it('withholds counts from 1 to 4 and shows the rest', () => {
    expect([0, 1, 4, 5, 1200].map(withholdSmall)).toEqual([0, null, null, 5, 1200]);
    expect(insightValue(null)).toBe('Fewer than 5');
    expect(insightValue(1200)).toBe('1,200');
    expect(insightValue(0)).toBe('0');
  });
});
