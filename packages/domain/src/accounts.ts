import { z } from 'zod';
import { reasonSchema } from './staff';

/**
 * Agency oversight of member accounts and of creative submissions. Staff see the least
 * that lets them do the job: an account's standing and history, never its password, its
 * private messages or its private work; a submission's facts, never the work itself.
 */

export const accountStatuses = [
  { key: 'active', label: 'Active', summary: 'Full use of the platform.' },
  {
    key: 'restricted',
    label: 'Restricted',
    summary: 'Can sign in and read, but cannot post, message, apply or submit work.',
  },
  { key: 'suspended', label: 'Suspended', summary: 'Cannot sign in.' },
] as const;
export type AccountStatus = (typeof accountStatuses)[number]['key'];
export const accountStatusSchema = z.enum(
  accountStatuses.map((status) => status.key) as [AccountStatus, ...AccountStatus[]],
);
export const accountStatusLabel = (key: AccountStatus): string =>
  accountStatuses.find((status) => status.key === key)!.label;
export const accountStatusSummary = (key: AccountStatus): string =>
  accountStatuses.find((status) => status.key === key)!.summary;

export const accountActions = [
  { key: 'restrict', label: 'Restrict', from: ['active'], to: 'restricted' },
  { key: 'suspend', label: 'Suspend', from: ['active', 'restricted'], to: 'suspended' },
  { key: 'reinstate', label: 'Reinstate', from: ['restricted', 'suspended'], to: 'active' },
] as const satisfies readonly {
  key: string;
  label: string;
  from: readonly AccountStatus[];
  to: AccountStatus;
}[];
export type AccountActionKey = (typeof accountActions)[number]['key'];

/** The actions that make sense for an account in this standing. */
export function accountActionsFor(status: AccountStatus) {
  return accountActions.filter((action) => (action.from as readonly string[]).includes(status));
}

export function accountStatusAfter(
  status: AccountStatus,
  action: AccountActionKey,
): AccountStatus | null {
  return accountActionsFor(status).find((item) => item.key === action)?.to ?? null;
}

export const accountActionSchema = z
  .object({
    action: z.enum(
      accountActions.map((item) => item.key) as [AccountActionKey, ...AccountActionKey[]],
    ),
    reason: reasonSchema,
  })
  .meta({ id: 'AccountAction' });
export type AccountAction = z.infer<typeof accountActionSchema>;

/** "a••••@example.test": enough for support to confirm an address, not enough to copy it. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return '••••';
  return `${email[0]}••••${email.slice(at)}`;
}

export const memberAccountSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    /** Always masked. The full address is never sent to the admin app. */
    email: z.string(),
    headline: z.string(),
    location: z.string(),
    joinedAt: z.iso.datetime(),
    status: accountStatusSchema,
    /** Open reports about this person's content. A count, never who reported. */
    openReports: z.number().int().nonnegative(),
    organizations: z.array(z.string()),
    synthetic: z.boolean(),
  })
  .meta({ id: 'MemberAccount' });
export type MemberAccount = z.infer<typeof memberAccountSchema>;

export const accountEventSchema = z.object({
  at: z.iso.datetime(),
  action: z.enum(['joined', 'restrict', 'suspend', 'reinstate']),
  by: z.string(),
  reason: z.string().optional(),
});

export const memberAccountDetailSchema = memberAccountSchema
  .extend({
    /** Newest first. Staff actions on this account, each with who and why. */
    history: z.array(accountEventSchema),
  })
  .meta({ id: 'MemberAccountDetail' });
export type MemberAccountDetail = z.infer<typeof memberAccountDetailSchema>;

export const PEOPLE_QUERY_MAX = 80;
export const peopleQuerySchema = z.object({
  q: z.string().trim().max(PEOPLE_QUERY_MAX).optional(),
  status: accountStatusSchema.optional(),
});

export const memberAccountListSchema = z
  .object({ items: z.array(memberAccountSchema), total: z.number().int(), demo: z.boolean() })
  .meta({ id: 'MemberAccountList' });

/** Matches on name only. Searching by email needs the whole address, never part of one. */
export function matchesPerson(
  person: { name: string },
  fullEmail: string,
  query: string | undefined,
): boolean {
  const needle = (query ?? '').trim().toLowerCase();
  if (!needle) return true;
  if (needle.includes('@')) return fullEmail.toLowerCase() === needle;
  return person.name.toLowerCase().includes(needle);
}

export const SUBMISSION_FLAG_TARGET_HOURS = 24;

export const submissionFlagKinds = [
  {
    key: 'access_after_withdrawal',
    label: 'Access kept after withdrawal',
    summary: 'The creator withdrew the work but the recipient can still open it.',
  },
  {
    key: 'recipient_unverified',
    label: 'Recipient no longer verified',
    summary: 'The organization holding this work is no longer verified.',
  },
  {
    key: 'creator_complaint',
    label: 'Creator complaint',
    summary: 'The creator says the work is being used beyond what they agreed to.',
  },
  {
    key: 'held_too_long',
    label: 'Held past the listing',
    summary: 'The listing closed long ago and the recipient still has access.',
  },
] as const;
export type SubmissionFlagKind = (typeof submissionFlagKinds)[number]['key'];
export const submissionFlagLabel = (key: SubmissionFlagKind): string =>
  submissionFlagKinds.find((kind) => kind.key === key)!.label;
export const submissionFlagSummary = (key: SubmissionFlagKind): string =>
  submissionFlagKinds.find((kind) => kind.key === key)!.summary;

export const submissionFlagDecisions = [
  { key: 'end_access', label: 'End recipient access', status: 'access_ended' },
  { key: 'no_action', label: 'No action', status: 'cleared' },
] as const;
export type SubmissionFlagDecisionKey = (typeof submissionFlagDecisions)[number]['key'];
export type SubmissionFlagStatus = 'open' | (typeof submissionFlagDecisions)[number]['status'];
export const submissionFlagStatusLabels: Record<SubmissionFlagStatus, string> = {
  open: 'Waiting',
  access_ended: 'Access ended',
  cleared: 'No action',
};

export function submissionFlagStatusAfter(decision: SubmissionFlagDecisionKey) {
  return submissionFlagDecisions.find((item) => item.key === decision)!.status;
}

/**
 * What staff may know about a submission. There is deliberately no field for the work's
 * contents, a file, a link or a preview: oversight never opens the work.
 */
export const submissionFlagSchema = z
  .object({
    id: z.string(),
    kind: z.enum(
      submissionFlagKinds.map((kind) => kind.key) as [SubmissionFlagKind, ...SubmissionFlagKind[]],
    ),
    note: z.string(),
    submission: z.object({
      id: z.string(),
      /** The title the creator gave it, and its type, for example "Screenplay". */
      title: z.string(),
      workType: z.string(),
      creator: z.string(),
      recipient: z.string(),
      listing: z.string(),
      sentAt: z.iso.datetime(),
      /** How many of the recipient's seat holders can open the work right now. */
      seatsWithAccess: z.number().int().nonnegative(),
    }),
    raisedAt: z.iso.datetime(),
    status: z.enum(['open', 'access_ended', 'cleared']),
    decidedBy: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'SubmissionFlag' });
export type SubmissionFlag = z.infer<typeof submissionFlagSchema>;

export const submissionFlagListSchema = z
  .object({ items: z.array(submissionFlagSchema), targetHours: z.number(), demo: z.boolean() })
  .meta({ id: 'SubmissionFlagList' });

export const submissionFlagDecisionSchema = z
  .object({
    decision: z.enum(
      submissionFlagDecisions.map((item) => item.key) as [
        SubmissionFlagDecisionKey,
        ...SubmissionFlagDecisionKey[],
      ],
    ),
    reason: reasonSchema,
  })
  .meta({ id: 'SubmissionFlagDecision' });
