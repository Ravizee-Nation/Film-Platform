import { describe, expect, it } from 'vitest';
describe('appeals and partner status', () => {
  it('an appeal cannot be decided by the person whose decision it challenges', async () => {
    const { appealBlocker } = await import('./staff-queues');
    expect(appealBlocker({ originalDeciderId: 'staff-1' }, 'staff-1')).toMatch(
      /someone else must decide/,
    );
    expect(appealBlocker({ originalDeciderId: 'staff-1' }, 'staff-2')).toBeNull();
    expect(appealBlocker({}, 'staff-1')).toBeNull();
  });

  it('gives each role only the queues its job needs', async () => {
    const { staffCan } = await import('./staff');
    const can = (permission: 'appeals.review' | 'partners.review') =>
      (
        [
          'owner',
          'administrator',
          'verification_officer',
          'moderator',
          'support_agent',
          'analyst',
          'editor',
        ] as const
      ).filter((role) => staffCan(role, permission));
    expect(can('appeals.review')).toEqual(['owner', 'administrator', 'moderator']);
    expect(can('partners.review')).toEqual(['owner', 'administrator', 'verification_officer']);
  });

  it('partner status wording never promises a transaction', async () => {
    const { partnerStatusReviewFacts, staffQueues } = await import('./staff-queues');
    expect(partnerStatusReviewFacts.join(' ')).toContain('permits no transaction');
    expect(staffQueues.partner_status.decisions.map((d) => d.key)).toEqual([
      'approve',
      'more_information',
      'decline',
    ]);
  });
});
