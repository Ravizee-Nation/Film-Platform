import { describe, expect, it } from 'vitest';
import {
  accountActionSchema,
  accountActionsFor,
  accountStatusAfter,
  accountStatusLabel,
  maskEmail,
  matchesPerson,
  memberAccountDetailSchema,
  peopleQuerySchema,
  submissionFlagDecisionSchema,
  submissionFlagLabel,
  submissionFlagSchema,
  submissionFlagStatusAfter,
} from './accounts';
import { staffCan, staffRoles } from './staff';

const rolesWith = (permission: Parameters<typeof staffCan>[1]) =>
  staffRoles.map((role) => role.key).filter((role) => staffCan(role, permission));

describe('account standing', () => {
  it('offers only the actions that make sense for the current standing', () => {
    expect(accountActionsFor('active').map((item) => item.key)).toEqual(['restrict', 'suspend']);
    expect(accountActionsFor('restricted').map((item) => item.key)).toEqual([
      'suspend',
      'reinstate',
    ]);
    expect(accountActionsFor('suspended').map((item) => item.key)).toEqual(['reinstate']);
  });

  it('an action leads to one standing, or to nothing when it does not apply', () => {
    expect(accountStatusAfter('active', 'restrict')).toBe('restricted');
    expect(accountStatusAfter('restricted', 'suspend')).toBe('suspended');
    expect(accountStatusAfter('suspended', 'reinstate')).toBe('active');
    expect(accountStatusAfter('active', 'reinstate')).toBeNull();
    expect(accountStatusAfter('suspended', 'suspend')).toBeNull();
    expect(accountStatusAfter('restricted', 'restrict')).toBeNull();
    expect(accountStatusLabel('restricted')).toBe('Restricted');
  });

  it('an action needs a known choice and a real reason', () => {
    const reason = 'Repeated requests for money from applicants.';
    expect(accountActionSchema.safeParse({ action: 'suspend', reason }).success).toBe(true);
    for (const bad of [
      { action: 'suspend' },
      { action: 'suspend', reason: 'spam' },
      { action: 'delete', reason },
      { action: 'make_admin', reason },
    ])
      expect(accountActionSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
  });

  it('looking up accounts and acting on them are separate permissions', () => {
    expect(rolesWith('people.read')).toEqual([
      'owner',
      'administrator',
      'moderator',
      'support_agent',
    ]);
    expect(rolesWith('people.act')).toEqual(['owner', 'administrator', 'moderator']);
  });
});

describe('what staff see of a person', () => {
  it('masks an email address', () => {
    expect(maskEmail('amara@example.test')).toBe('a••••@example.test');
    expect(maskEmail('x@y.test')).toBe('x••••@y.test');
    expect(maskEmail('not-an-email')).toBe('••••');
    expect(maskEmail('@example.test')).toBe('••••');
  });

  it('finds by part of a name, or by a whole email address only', () => {
    const person = { name: 'Amara Okafor' };
    const email = 'amara@example.test';
    expect(matchesPerson(person, email, undefined)).toBe(true);
    expect(matchesPerson(person, email, '  ')).toBe(true);
    expect(matchesPerson(person, email, 'okaf')).toBe(true);
    expect(matchesPerson(person, email, 'AMARA@example.test')).toBe(true);
    expect(matchesPerson(person, email, 'amara@')).toBe(false);
    expect(matchesPerson(person, email, '@example.test')).toBe(false);
    expect(matchesPerson(person, email, 'diego')).toBe(false);
  });

  it('the account record has no field for a password, messages or private work', () => {
    const fields = Object.keys(memberAccountDetailSchema.shape);
    for (const forbidden of [
      'password',
      'messages',
      'conversations',
      'portfolio',
      'works',
      'phone',
    ])
      expect(fields).not.toContain(forbidden);
  });

  it('limits the search text and accepts only known standings', () => {
    expect(peopleQuerySchema.safeParse({ q: 'x'.repeat(81) }).success).toBe(false);
    expect(peopleQuerySchema.safeParse({ status: 'banned' }).success).toBe(false);
    expect(peopleQuerySchema.parse({ q: '  amara ' })).toEqual({ q: 'amara' });
  });
});

describe('submission oversight', () => {
  it('a flag describes the submission but has no field that could carry the work', () => {
    const fields = Object.keys(submissionFlagSchema.shape.submission.shape);
    expect(fields).toEqual([
      'id',
      'title',
      'workType',
      'creator',
      'recipient',
      'listing',
      'sentAt',
      'seatsWithAccess',
    ]);
    for (const forbidden of ['content', 'file', 'url', 'preview', 'excerpt', 'download'])
      expect(fields).not.toContain(forbidden);
  });

  it('each decision leads to one status and needs a reason', () => {
    expect(submissionFlagStatusAfter('end_access')).toBe('access_ended');
    expect(submissionFlagStatusAfter('no_action')).toBe('cleared');
    expect(
      submissionFlagDecisionSchema.safeParse({
        decision: 'end_access',
        reason: 'The creator withdrew this work.',
      }).success,
    ).toBe(true);
    expect(
      submissionFlagDecisionSchema.safeParse({ decision: 'open_work', reason: 'x'.repeat(20) })
        .success,
    ).toBe(false);
    expect(
      submissionFlagDecisionSchema.safeParse({ decision: 'end_access', reason: 'no' }).success,
    ).toBe(false);
    expect(submissionFlagLabel('access_after_withdrawal')).toBe('Access kept after withdrawal');
  });

  it('only roles holding submissions.oversee may work the queue', () => {
    expect(rolesWith('submissions.oversee')).toEqual(['owner', 'administrator', 'moderator']);
  });
});
