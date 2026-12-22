import { z } from 'zod';
import { reasonSchema, verificationCheckSchema } from './staff';

/**
 * Agency review of partner listings and of reported content. Both are staff decisions:
 * each needs a reason and is written to the audit log before it takes effect. The API
 * enforces who may decide; these rules are shared so every client words them the same way.
 */

export const LISTING_REVIEW_TARGET_HOURS = 24;
export const REPORT_REVIEW_TARGET_HOURS = 12;

export const listingDecisions = [
  { key: 'approve', label: 'Approve', status: 'approved', outcome: 'approved for publishing' },
  {
    key: 'request_changes',
    label: 'Request changes',
    status: 'changes_requested',
    outcome: 'sent back for changes',
  },
  { key: 'reject', label: 'Reject', status: 'rejected', outcome: 'rejected' },
] as const;
export type ListingDecisionKey = (typeof listingDecisions)[number]['key'];
export type ListingReviewStatus = 'pending' | (typeof listingDecisions)[number]['status'];

export const listingReviewStatusSchema = z.enum([
  'pending',
  'approved',
  'changes_requested',
  'rejected',
]);

export const listingReviewStatusLabels: Record<ListingReviewStatus, string> = {
  pending: 'Waiting',
  approved: 'Approved',
  changes_requested: 'Changes requested',
  rejected: 'Rejected',
};

export const listingReviewCaseSchema = z
  .object({
    id: z.string(),
    listing: z.object({
      id: z.string(),
      title: z.string(),
      /** Display label, for example "Casting call". */
      kind: z.string(),
      location: z.string(),
      /** What the listing says about pay, in the partner's words. */
      pay: z.string(),
      summary: z.string(),
    }),
    organization: z.object({ id: z.string(), name: z.string(), verified: z.boolean() }),
    submittedBy: z.string(),
    submittedAt: z.iso.datetime(),
    status: listingReviewStatusSchema,
    checks: z.array(verificationCheckSchema),
    decidedBy: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'ListingReviewCase' });
export type ListingReviewCase = z.infer<typeof listingReviewCaseSchema>;

export const listingReviewListSchema = z
  .object({ items: z.array(listingReviewCaseSchema), targetHours: z.number(), demo: z.boolean() })
  .meta({ id: 'ListingReviewList' });

export const listingDecisionSchema = z
  .object({
    decision: z.enum(
      listingDecisions.map((item) => item.key) as [ListingDecisionKey, ...ListingDecisionKey[]],
    ),
    reason: reasonSchema,
  })
  .meta({ id: 'ListingDecision' });
export type ListingDecision = z.infer<typeof listingDecisionSchema>;

export function listingStatusAfter(decision: ListingDecisionKey): ListingReviewStatus {
  return listingDecisions.find((item) => item.key === decision)!.status;
}

/**
 * A listing from an organization that is not verified may not be approved, whatever the
 * reviewer chooses: verification comes first. Returns why, or null when approval is open.
 */
export function approvalBlocker(item: Pick<ListingReviewCase, 'organization'>): string | null {
  return item.organization.verified
    ? null
    : `${item.organization.name} is not verified yet, so this listing cannot be approved. Verify the organization first, or send the listing back.`;
}

export const reportSubjectTypes = [
  { key: 'post', label: 'Post' },
  { key: 'profile', label: 'Profile' },
  { key: 'message', label: 'Message' },
  { key: 'listing', label: 'Listing' },
] as const;
export type ReportSubjectType = (typeof reportSubjectTypes)[number]['key'];

export const reportCategories = [
  { key: 'scam', label: 'Scam or request for money' },
  { key: 'harassment', label: 'Harassment or abuse' },
  { key: 'impersonation', label: 'Impersonation' },
  { key: 'spam', label: 'Spam' },
  { key: 'unsafe', label: 'Unsafe or inappropriate request' },
  { key: 'other', label: 'Something else' },
] as const;
export type ReportCategory = (typeof reportCategories)[number]['key'];

export const reportDecisions = [
  { key: 'dismiss', label: 'No action', status: 'dismissed', outcome: 'closed with no action' },
  { key: 'remove', label: 'Remove content', status: 'removed', outcome: 'removed' },
] as const;
export type ReportDecisionKey = (typeof reportDecisions)[number]['key'];
export type ContentReportStatus = 'open' | (typeof reportDecisions)[number]['status'];

export const contentReportStatusSchema = z.enum(['open', 'dismissed', 'removed']);

export const contentReportStatusLabels: Record<ContentReportStatus, string> = {
  open: 'Waiting',
  dismissed: 'No action',
  removed: 'Removed',
};

export const contentReportSchema = z
  .object({
    id: z.string(),
    subject: z.object({
      type: z.enum(
        reportSubjectTypes.map((item) => item.key) as [ReportSubjectType, ...ReportSubjectType[]],
      ),
      id: z.string(),
      /** What a moderator calls it, for example "Post by Dario Vance". */
      label: z.string(),
      author: z.string(),
      /** Only the reported item itself. Never the surrounding conversation or account. */
      excerpt: z.string(),
    }),
    category: z.enum(
      reportCategories.map((item) => item.key) as [ReportCategory, ...ReportCategory[]],
    ),
    /** How many separate people reported this item. Reporters are never named here. */
    reportCount: z.number().int().positive(),
    reporterNote: z.string(),
    firstReportedAt: z.iso.datetime(),
    status: contentReportStatusSchema,
    decidedBy: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'ContentReport' });
export type ContentReport = z.infer<typeof contentReportSchema>;

export const contentReportListSchema = z
  .object({ items: z.array(contentReportSchema), targetHours: z.number(), demo: z.boolean() })
  .meta({ id: 'ContentReportList' });

export const reportDecisionSchema = z
  .object({
    decision: z.enum(
      reportDecisions.map((item) => item.key) as [ReportDecisionKey, ...ReportDecisionKey[]],
    ),
    reason: reasonSchema,
  })
  .meta({ id: 'ReportDecision' });
export type ReportDecision = z.infer<typeof reportDecisionSchema>;

export function reportStatusAfter(decision: ReportDecisionKey): ContentReportStatus {
  return reportDecisions.find((item) => item.key === decision)!.status;
}

export const reportCategoryLabel = (key: ReportCategory): string =>
  reportCategories.find((item) => item.key === key)!.label;
export const reportSubjectLabel = (key: ReportSubjectType): string =>
  reportSubjectTypes.find((item) => item.key === key)!.label;

/** Hours a case has waited, and whether that is past its target. */
export function waitingAgainstTarget(
  since: string,
  now: number,
  targetHours: number,
): { hours: number; overTarget: boolean } {
  const hours = Math.max(0, (now - Date.parse(since)) / 3_600_000);
  return { hours, overTarget: hours > targetHours };
}

/** Queue order: still waiting first, longest-waiting at the top; decided cases after. */
export function byLongestWaiting<T>(
  items: readonly T[],
  isWaiting: (item: T) => boolean,
  since: (item: T) => string,
): T[] {
  return [...items].sort(
    (a, b) =>
      Number(isWaiting(b)) - Number(isWaiting(a)) || Date.parse(since(a)) - Date.parse(since(b)),
  );
}
