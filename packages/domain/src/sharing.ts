import { z } from 'zod';
import { workKindSchema } from './studio';

/**
 * Who can open a member's work, and who has asked to. A member's own view: the
 * server builds it for the signed-in member only, and it is never shown to anyone
 * else. Access is always to named items, for a stated reason, and can be ended.
 */

export const shareReasons = ['application', 'access_request', 'direct'] as const;
export type ShareReason = (typeof shareReasons)[number];
export const shareReasonLabels: Record<ShareReason, string> = {
  application: 'Sent with an application',
  access_request: 'You approved their request',
  direct: 'You shared it with them',
};

const partySchema = z.object({
  name: z.string(),
  kind: z.enum(['organization', 'person']),
  verified: z.boolean(),
  /** The public page to open; null when there is none. */
  id: z.string().nullable(),
});
export type SharingParty = z.infer<typeof partySchema>;

export const shareSchema = z.object({
  id: z.string(),
  recipient: partySchema,
  /** The names of the items they can open. Nothing else of the member's is included. */
  items: z.array(z.string()).min(1),
  reason: z.enum(shareReasons),
  /** What it was shared for, e.g. the listing's title. */
  context: z.string(),
  /** The application this belongs to, when there is one. */
  applicationId: z.string().nullable(),
  grantedAt: z.iso.datetime(),
  status: z.enum(['active', 'ended']),
  endedAt: z.iso.datetime().nullable(),
  /** Why access ended, in the member's words. */
  endedReason: z.string().nullable(),
});
export type Share = z.infer<typeof shareSchema>;

export const accessRequestStatuses = ['pending', 'approved', 'declined'] as const;
export type AccessRequestStatus = (typeof accessRequestStatuses)[number];
export const accessRequestStatusLabels: Record<AccessRequestStatus, string> = {
  pending: 'Waiting for you',
  approved: 'Approved',
  declined: 'Declined',
};

export const accessRequestSchema = z.object({
  id: z.string(),
  requester: partySchema,
  work: z.object({ title: z.string(), kind: workKindSchema }),
  /** Why they are asking, in their words. */
  message: z.string().max(500),
  requestedAt: z.iso.datetime(),
  status: z.enum(accessRequestStatuses),
  decidedAt: z.iso.datetime().nullable(),
});
export type AccessRequest = z.infer<typeof accessRequestSchema>;

export const studioSharingSchema = z
  .object({
    viewer: z.object({ name: z.string(), profileId: z.string() }),
    shares: z.array(shareSchema),
    requests: z.array(accessRequestSchema),
    demo: z.boolean(),
  })
  .meta({ id: 'StudioSharing' });
export type StudioSharing = z.infer<typeof studioSharingSchema>;

export const activeShares = (shares: readonly Share[]) =>
  shares.filter((share) => share.status === 'active');
export const pendingRequests = (requests: readonly AccessRequest[]) =>
  requests.filter((request) => request.status === 'pending');

/** "3 people or organizations can open your work right now." */
export function sharingSummary(shares: readonly Share[]): string {
  const recipients = new Set(activeShares(shares).map((share) => share.recipient.name)).size;
  if (recipients === 0) return 'Nobody else can open your work right now.';
  return recipients === 1
    ? '1 person or organization can open your work right now.'
    : `${recipients} people or organizations can open your work right now.`;
}

/** Ending access stops future opening. It cannot recall a copy already taken. */
export const ENDING_ACCESS_NOTE =
  'Ending access stops them opening your work from then on. It cannot take back a copy they have already made, which is why every share is recorded here.';
