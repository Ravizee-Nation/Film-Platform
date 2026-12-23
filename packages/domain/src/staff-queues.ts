import { z } from 'zod';
import { reasonSchema, type StaffPermission } from './staff';

/**
 * Two simple staff queues that share one shape: profiles flagged for review, and support
 * requests. A case carries only what the reviewer needs to decide: no contact details,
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
} as const satisfies Record<string, Queue>;
export type StaffQueueKey = keyof typeof staffQueues;

const statusLabels: Record<string, string> = {
  open: 'Waiting',
  cleared: 'No change needed',
  changes_requested: 'Changes requested',
  hidden: 'Hidden from Discover',
  resolved: 'Resolved',
  escalated: 'Passed to an administrator',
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
