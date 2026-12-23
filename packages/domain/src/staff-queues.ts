import { z } from 'zod';
import { reasonSchema, type StaffPermission } from './staff';

/**
 * Simple staff queues that share one shape: profiles flagged for review, support
 * requests, appeals against staff decisions, and requests for partner status. A case carries only what the reviewer needs to decide: no contact details,
 * no private messages, no private portfolio items.
 */
export const staffCaseSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    subtitle: z.string(),
    facts: z.array(z.object({ label: z.string(), value: z.string() })),
    sections: z.array(z.object({ heading: z.string(), text: z.string() })),
    openedAt: z.iso.datetime(),
    /** "open", or the status a decision leaves it in. */
    status: z.string(),
    decidedBy: z.string().optional(),
    /**
     * Appeals only: the staff member whose decision is under appeal. They may read the
     * appeal but may not decide it.
     */
    originalDecisionBy: z.string().optional(),
    /** Appeals only: that staff member's id, which the server compares. */
    originalDeciderId: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'StaffCase' });
export type StaffCase = z.infer<typeof staffCaseSchema>;

export const staffCaseListSchema = z
  .object({ items: z.array(staffCaseSchema), targetHours: z.number(), demo: z.boolean() })
  .meta({ id: 'StaffCaseList' });

type Decision = { key: string; label: string; status: string; tone: 'ok' | 'warn' | 'bad' };
type Queue = {
  permission: StaffPermission;
  targetHours: number;
  /** Who is told the reason. */
  hint: string;
  decisions: readonly Decision[];
};

export const staffQueues = {
  profiles: {
    permission: 'profiles.review',
    targetHours: 48,
    hint: 'The member is told this reason.',
    decisions: [
      { key: 'clear', label: 'No change needed', status: 'cleared', tone: 'ok' },
      {
        key: 'request_changes',
        label: 'Ask the member to change it',
        status: 'changes_requested',
        tone: 'warn',
      },
      { key: 'hide', label: 'Hide from Discover', status: 'hidden', tone: 'bad' },
    ],
  },
  support: {
    permission: 'support.handle',
    targetHours: 24,
    hint: 'The person who asked is told this reason.',
    decisions: [
      { key: 'resolve', label: 'Resolved', status: 'resolved', tone: 'ok' },
      { key: 'escalate', label: 'Pass to an administrator', status: 'escalated', tone: 'warn' },
    ],
  },
  appeals: {
    permission: 'appeals.review',
    targetHours: 72,
    hint: 'The person who appealed is told this reason.',
    decisions: [
      { key: 'uphold', label: 'The original decision stands', status: 'upheld', tone: 'warn' },
      { key: 'overturn', label: 'Reverse the original decision', status: 'overturned', tone: 'ok' },
    ],
  },
  partner_status: {
    permission: 'partners.review',
    targetHours: 120,
    hint: 'The person who asked is told this reason.',
    decisions: [
      { key: 'approve', label: 'Approve partner status', status: 'partner_approved', tone: 'ok' },
      {
        key: 'more_information',
        label: 'Ask for more information',
        status: 'information_requested',
        tone: 'warn',
      },
      { key: 'decline', label: 'Do not approve', status: 'partner_declined', tone: 'bad' },
    ],
  },
} as const satisfies Record<string, Queue>;
export type StaffQueueKey = keyof typeof staffQueues;

const statusLabels: Record<string, string> = {
  open: 'Waiting',
  cleared: 'No change needed',
  changes_requested: 'Changes requested',
  hidden: 'Hidden from Discover',
  resolved: 'Resolved',
  escalated: 'Passed to an administrator',
  upheld: 'Original decision stands',
  overturned: 'Original decision reversed',
  partner_approved: 'Partner status approved',
  information_requested: 'More information requested',
  partner_declined: 'Not approved',
};
export const staffCaseStatusLabel = (status: string): string => statusLabels[status] ?? status;

export function staffCaseOutcome(queue: StaffQueueKey, decision: string): Decision | undefined {
  return (staffQueues[queue].decisions as readonly Decision[]).find(
    (item) => item.key === decision,
  );
}
export function staffCaseTone(queue: StaffQueueKey, status: string): 'ok' | 'warn' | 'bad' {
  return (
    (staffQueues[queue].decisions as readonly Decision[]).find((item) => item.status === status)
      ?.tone ?? 'ok'
  );
}

export const profileReviewDecisionSchema = z
  .object({ decision: z.enum(['clear', 'request_changes', 'hide']), reason: reasonSchema })
  .meta({ id: 'ProfileReviewDecision' });
export const supportDecisionSchema = z
  .object({ decision: z.enum(['resolve', 'escalate']), reason: reasonSchema })
  .meta({ id: 'SupportDecision' });
export type ProfileReviewDecision = z.infer<typeof profileReviewDecisionSchema>;
export type SupportDecision = z.infer<typeof supportDecisionSchema>;

export const appealDecisionSchema = z
  .object({ decision: z.enum(['uphold', 'overturn']), reason: reasonSchema })
  .meta({ id: 'AppealDecision' });
export const partnerStatusDecisionSchema = z
  .object({ decision: z.enum(['approve', 'more_information', 'decline']), reason: reasonSchema })
  .meta({ id: 'PartnerStatusDecision' });
export type AppealDecision = z.infer<typeof appealDecisionSchema>;
export type PartnerStatusDecision = z.infer<typeof partnerStatusDecisionSchema>;

/**
 * An appeal is decided by someone other than the person whose decision it challenges.
 * Returns why this staff member may not decide it, or null when they may.
 */
export function appealBlocker(
  item: { originalDeciderId?: string },
  staffId: string,
): string | null {
  return item.originalDeciderId && item.originalDeciderId === staffId
    ? 'You made the decision under appeal, so someone else must decide this appeal.'
    : null;
}

/** What approving partner status does and does not do. Shown above the queue. */
export const partnerStatusReviewFacts = [
  'Approval lets the person see projects opened to partners and ask owners to read a pitch.',
  'It is not a financial or legal qualification, and it permits no transaction on the platform.',
  'The criteria are not set. They will be written with legal advice before this queue opens.',
] as const;

/** How staff sign-in will work. Described only: it is not built. */
export const staffSignInPlan = [
  {
    title: 'A separate staff account',
    body: 'Staff sign in to the admin with an agency account that is separate from any member account. Member accounts can never open the admin.',
  },
  {
    title: 'Two steps, always',
    body: 'A password and a second step (an authenticator app or a security key). Text-message codes are not accepted.',
  },
  {
    title: 'Short sessions',
    body: 'A staff session ends after a period without activity, and sensitive actions ask for the second step again.',
  },
  {
    title: 'Roles come from the server',
    body: 'The role is read from the staff record on every request. Nothing in the browser can grant or change it.',
  },
  {
    title: 'Every sign-in is recorded',
    body: 'Successful and failed staff sign-ins go to the audit log, and repeated failures lock the account.',
  },
] as const;
