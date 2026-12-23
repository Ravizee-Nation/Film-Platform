import { z } from 'zod';
import { materialKindSchema, opportunityKindSchema } from './opportunities';

/**
 * A member's own applications: what they sent, where it stands and what happened.
 * The member sees their own status words, never the reviewing team's internal
 * stages or notes.
 */
export const myApplicationStatuses = [
  'sent',
  'in_review',
  'shortlisted',
  'not_selected',
  'withdrawn',
] as const;
export const myApplicationStatusSchema = z.enum(myApplicationStatuses);
export type MyApplicationStatus = z.infer<typeof myApplicationStatusSchema>;

export const myApplicationStatusLabels: Record<MyApplicationStatus, string> = {
  sent: 'Sent',
  in_review: 'Being reviewed',
  shortlisted: 'Shortlisted',
  not_selected: 'Not selected',
  withdrawn: 'Withdrawn',
};
/** What each status means for the member, in a sentence. */
export const myApplicationStatusMeaning: Record<MyApplicationStatus, string> = {
  sent: 'The organization has your application and has not opened it yet.',
  in_review: 'Someone on the team has opened your application.',
  shortlisted: 'You are on the shortlist. The organization will contact you through Messages.',
  not_selected: 'The organization has decided not to take this application further.',
  withdrawn: 'You withdrew this application. The organization can no longer open what you sent.',
};

const OPEN: readonly MyApplicationStatus[] = ['sent', 'in_review', 'shortlisted'];
export const isOpenApplication = (status: MyApplicationStatus): boolean => OPEN.includes(status);
/** An application can be withdrawn while it is still open. */
export const canWithdrawApplication = isOpenApplication;

export const myApplicationFilters = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'In progress' },
  { key: 'closed', label: 'Finished' },
] as const;
export type MyApplicationFilterKey = (typeof myApplicationFilters)[number]['key'];
export function isMyApplicationFilter(value: string | undefined): value is MyApplicationFilterKey {
  return myApplicationFilters.some((filter) => filter.key === value);
}
export function filterMyApplications<T extends { status: MyApplicationStatus }>(
  items: readonly T[],
  filter: MyApplicationFilterKey,
): T[] {
  if (filter === 'all') return [...items];
  return items.filter((item) => isOpenApplication(item.status) === (filter === 'open'));
}
export function myApplicationCounts(
  items: readonly { status: MyApplicationStatus }[],
): Record<MyApplicationFilterKey, number> {
  const open = items.filter((item) => isOpenApplication(item.status)).length;
  return { all: items.length, open, closed: items.length - open };
}

export const myApplicationSummarySchema = z.object({
  id: z.string().min(1),
  /** The receipt number the member can quote to support. */
  reference: z.string().min(1),
  listing: z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    kind: opportunityKindSchema,
    organizationName: z.string(),
    organizationVerified: z.boolean(),
  }),
  status: myApplicationStatusSchema,
  sentAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  synthetic: z.boolean(),
});
export type MyApplicationSummary = z.infer<typeof myApplicationSummarySchema>;

export const myApplicationsSchema = z
  .object({
    viewer: z.object({ name: z.string(), profileId: z.string() }),
    /** Most recently updated first. */
    items: z.array(myApplicationSummarySchema),
    demo: z.boolean(),
  })
  .meta({ id: 'MyApplications' });
export type MyApplications = z.infer<typeof myApplicationsSchema>;

export const myApplicationDetailSchema = z
  .object({
    viewer: z.object({ name: z.string(), profileId: z.string() }),
    application: myApplicationSummarySchema,
    /** What was sent. Names only: files are never included here. */
    materials: z.array(
      z.object({
        label: z.string(),
        kind: materialKindSchema,
        /** True when it is the member's own original creative work. */
        originalWork: z.boolean(),
      }),
    ),
    answers: z.array(z.object({ question: z.string(), answer: z.string() })),
    note: z.string(),
    /** The terms shown before sending. They bind the organization. */
    rightsNotice: z.string(),
    /** Oldest first. Only what the member is entitled to know. */
    timeline: z.array(z.object({ at: z.iso.datetime(), title: z.string(), detail: z.string() })),
    demo: z.boolean(),
  })
  .meta({ id: 'MyApplicationDetail' });
export type MyApplicationDetail = z.infer<typeof myApplicationDetailSchema>;

/** Listings a person has saved, newest first. Kept on the device until accounts exist. */
export const SAVED_LISTINGS_MAX = 50;
export const savedListingsSchema = z.array(z.string().min(1).max(64)).max(SAVED_LISTINGS_MAX);

export function parseSavedListings(value: unknown): string[] {
  const parsed = savedListingsSchema.safeParse(value);
  return parsed.success ? [...new Set(parsed.data)] : [];
}
/** Adds the listing to the front, or removes it if it is already saved. */
export function toggleSavedListing(saved: readonly string[], id: string): string[] {
  if (saved.includes(id)) return saved.filter((candidate) => candidate !== id);
  return [id, ...saved].slice(0, SAVED_LISTINGS_MAX);
}
