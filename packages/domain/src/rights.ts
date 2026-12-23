import { z } from 'zod';
import { reasonSchema } from './staff';

/**
 * Rights complaints: someone says an item on the platform uses their work, name, image
 * or voice without permission. This models the agency's own review only. It is not a
 * statutory notice-and-takedown procedure: the wording, the time limits and the reply
 * (counter-notice) process need legal advice before any real complaint is handled.
 */
export const RIGHTS_COMPLAINT_TARGET_HOURS = 72;

export const rightsClaimTypes = [
  { key: 'copyright', label: 'Copyright' },
  { key: 'likeness', label: 'Name, image or voice' },
  { key: 'trademark', label: 'Trademark' },
  { key: 'other', label: 'Other right' },
] as const;
export type RightsClaimType = (typeof rightsClaimTypes)[number]['key'];
export const rightsClaimLabel = (key: RightsClaimType): string =>
  rightsClaimTypes.find((item) => item.key === key)!.label;

export const rightsSubjectTypes = [
  { key: 'portfolio_item', label: 'Portfolio item' },
  { key: 'post', label: 'Post' },
  { key: 'listing', label: 'Listing' },
  { key: 'profile', label: 'Profile' },
] as const;
export type RightsSubjectType = (typeof rightsSubjectTypes)[number]['key'];
export const rightsSubjectLabel = (key: RightsSubjectType): string =>
  rightsSubjectTypes.find((item) => item.key === key)!.label;

export const rightsCapacities = [
  { key: 'owner', label: 'the rights holder' },
  { key: 'agent', label: 'acting for the rights holder' },
] as const;
export type RightsCapacity = (typeof rightsCapacities)[number]['key'];
export const rightsCapacityLabel = (key: RightsCapacity): string =>
  rightsCapacities.find((item) => item.key === key)!.label;

export const rightsDecisions = [
  { key: 'remove', label: 'Take the item down', status: 'removed' },
  { key: 'request_info', label: 'Ask for more information', status: 'info_requested' },
  { key: 'reject', label: 'Reject the complaint', status: 'rejected' },
] as const;
export type RightsDecisionKey = (typeof rightsDecisions)[number]['key'];
export type RightsComplaintStatus = 'open' | (typeof rightsDecisions)[number]['status'];
export const rightsComplaintStatusLabels: Record<RightsComplaintStatus, string> = {
  open: 'Waiting',
  removed: 'Taken down',
  info_requested: 'More information requested',
  rejected: 'Rejected',
};
export function rightsStatusAfter(decision: RightsDecisionKey): RightsComplaintStatus {
  return rightsDecisions.find((item) => item.key === decision)!.status;
}

export const rightsComplaintSchema = z
  .object({
    id: z.string(),
    claimType: z.enum(
      rightsClaimTypes.map((item) => item.key) as [RightsClaimType, ...RightsClaimType[]],
    ),
    /** Contact details are held on file and never returned here. */
    complainant: z.object({
      name: z.string(),
      capacity: z.enum(['owner', 'agent']),
      /** They confirmed the complaint is accurate and that they may make it. */
      statementConfirmed: z.boolean(),
    }),
    subject: z.object({
      type: z.enum(
        rightsSubjectTypes.map((item) => item.key) as [RightsSubjectType, ...RightsSubjectType[]],
      ),
      id: z.string(),
      label: z.string(),
      /** The member or organization that put the item on the platform. */
      postedBy: z.string(),
    }),
    /** What the complainant says is theirs, in their words. */
    claimedWork: z.string(),
    description: z.string(),
    receivedAt: z.iso.datetime(),
    status: z.enum(['open', 'removed', 'info_requested', 'rejected']),
    decidedBy: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'RightsComplaint' });
export type RightsComplaint = z.infer<typeof rightsComplaintSchema>;

export const rightsComplaintListSchema = z
  .object({ items: z.array(rightsComplaintSchema), targetHours: z.number(), demo: z.boolean() })
  .meta({ id: 'RightsComplaintList' });

export const rightsDecisionSchema = z
  .object({
    decision: z.enum(
      rightsDecisions.map((item) => item.key) as [RightsDecisionKey, ...RightsDecisionKey[]],
    ),
    reason: reasonSchema,
  })
  .meta({ id: 'RightsDecision' });
export type RightsDecision = z.infer<typeof rightsDecisionSchema>;

/**
 * An item is only taken down on a complaint whose maker has confirmed their statement.
 * Returns why a takedown is not open, or null when it is.
 */
export function takedownBlocker(item: Pick<RightsComplaint, 'complainant'>): string | null {
  return item.complainant.statementConfirmed
    ? null
    : `${item.complainant.name} has not confirmed that the complaint is accurate, so the item cannot be taken down on it. Ask for more information, or reject the complaint.`;
}
