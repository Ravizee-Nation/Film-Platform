import { z } from 'zod';
import { MESSAGE_BODY_MAX } from './messaging';
import { aSeat, seatCan, seatPermissionSchema, seatRoleSchema, type SeatRole } from './workspace';

/**
 * The organization inbox: conversations between an organization and individual
 * people, shared by every seat that may contact candidates. Shared by the API,
 * web and mobile.
 *
 * A conversation belongs to the organization, not to the seat holder who wrote
 * in it: when someone leaves, the conversation stays. Each message from the
 * organization shows which seat holder wrote it. Messages go through the
 * platform; a person's contact details are never part of a thread.
 */
export const threadStatuses = ['needs_reply', 'waiting', 'request_pending', 'closed'] as const;
export const threadStatusSchema = z.enum(threadStatuses);
export type ThreadStatus = z.infer<typeof threadStatusSchema>;
export const threadStatusLabels: Record<ThreadStatus, string> = {
  needs_reply: 'Needs a reply',
  waiting: 'Waiting for them',
  request_pending: 'Request not answered yet',
  closed: 'Closed',
};

/** What a conversation is about. An application always names its listing. */
export const threadTopicSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('application'),
    title: z.string(),
    listingId: z.string(),
    applicantId: z.string(),
  }),
  z.object({ kind: z.literal('enquiry'), title: z.string() }),
]);
export type ThreadTopic = z.infer<typeof threadTopicSchema>;

export const threadSummarySchema = z.object({
  id: z.string().min(1),
  person: z.object({
    name: z.string().min(1),
    headline: z.string(),
    /** Set when the person has a public profile. */
    profileId: z.string().nullable(),
  }),
  topic: threadTopicSchema,
  status: threadStatusSchema,
  /** The seat holder looking after this conversation. */
  handledBy: z.string(),
  lastMessageAt: z.iso.datetime(),
  preview: z.string(),
  messages: z.number().int().min(1),
});
export type ThreadSummary = z.infer<typeof threadSummarySchema>;

export const threadMessageSchema = z.object({
  id: z.string().min(1),
  from: z.enum(['organization', 'person']),
  /** The seat holder who wrote for the organization, or the person. */
  author: z.string().min(1),
  body: z.string().min(1).max(MESSAGE_BODY_MAX),
  sentAt: z.iso.datetime(),
});
export type ThreadMessage = z.infer<typeof threadMessageSchema>;

const inboxContext = {
  viewer: z.object({ name: z.string() }),
  organization: z.object({ id: z.string(), name: z.string(), verified: z.boolean() }),
  /** The seat the viewer really holds. */
  seat: seatRoleSchema,
  /** The seat this response was prepared for (a demonstration viewpoint). */
  viewingAs: seatRoleSchema,
  permissions: z.array(seatPermissionSchema),
  synthetic: z.literal(true),
};

export const organizationInboxSchema = z
  .object({ ...inboxContext, threads: z.array(threadSummarySchema) })
  .meta({ id: 'OrganizationInbox' });
export type OrganizationInbox = z.infer<typeof organizationInboxSchema>;

export const organizationThreadSchema = z
  .object({ ...inboxContext, thread: threadSummarySchema, messages: z.array(threadMessageSchema) })
  .meta({ id: 'OrganizationThread' });
export type OrganizationThread = z.infer<typeof organizationThreadSchema>;

export const threadFilters = [
  { key: 'all', label: 'All' },
  { key: 'needs_reply', label: threadStatusLabels.needs_reply },
  { key: 'waiting', label: threadStatusLabels.waiting },
  { key: 'request_pending', label: 'Requests' },
  { key: 'closed', label: threadStatusLabels.closed },
] as const;
export type ThreadFilterKey = (typeof threadFilters)[number]['key'];
export function isThreadFilter(value: string | undefined): value is ThreadFilterKey {
  return threadFilters.some((filter) => filter.key === value);
}

/** Conversations for one filter, the ones that need a reply first, then newest first. */
export function filterThreads<T extends Pick<ThreadSummary, 'status' | 'lastMessageAt'>>(
  threads: readonly T[],
  filter: ThreadFilterKey,
): T[] {
  return threads
    .filter((thread) => filter === 'all' || thread.status === filter)
    .sort(
      (a, b) =>
        Number(b.status === 'needs_reply') - Number(a.status === 'needs_reply') ||
        b.lastMessageAt.localeCompare(a.lastMessageAt),
    );
}

export function threadCounts(
  threads: readonly Pick<ThreadSummary, 'status'>[],
): Record<ThreadFilterKey, number> {
  const counts = { all: threads.length, needs_reply: 0, waiting: 0, request_pending: 0, closed: 0 };
  for (const thread of threads) counts[thread.status] += 1;
  return counts;
}

export interface InboxRuling {
  canRead: boolean;
  /** What this seat may do in the organization inbox, in words. */
  note: string;
}

/**
 * Who may read and write in the organization inbox. A Reviewer cannot contact
 * candidates, so a Reviewer does not read the conversations either.
 */
export function inboxRuling(role: SeatRole): InboxRuling {
  return seatCan(role, 'candidates.message')
    ? {
        canRead: true,
        note: `${aSeat(role)} reads every conversation the organization has and may reply for it.`,
      }
    : {
        canRead: false,
        note: `${aSeat(role)} does not include the organization inbox. A Recruiter, Admin or Owner contacts people.`,
      };
}
