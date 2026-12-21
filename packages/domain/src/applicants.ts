import { z } from 'zod';
import { materialKindSchema, opportunityKindSchema } from './opportunities';
import {
  listingStateSchema,
  seatCan,
  seatPermissionSchema,
  seatRoleLabel,
  seatRoleSchema,
  type SeatRole,
} from './workspace';

/**
 * Reviewing the people who applied to a listing. Shared by the API, web and
 * mobile. An application is what one person chose to send to one listing: the
 * reviewing organization sees that and the person's public profile, nothing else.
 */
export const applicantStages = ['new', 'reviewed', 'shortlisted', 'declined'] as const;
export const applicantStageSchema = z.enum(applicantStages);
export type ApplicantStage = z.infer<typeof applicantStageSchema>;
export const applicantStageLabels: Record<ApplicantStage, string> = {
  new: 'To review',
  reviewed: 'Reviewed',
  shortlisted: 'Shortlisted',
  declined: 'Not progressing',
};

export const applicantFilters = [
  { key: 'all', label: 'All' },
  { key: 'new', label: applicantStageLabels.new },
  { key: 'reviewed', label: applicantStageLabels.reviewed },
  { key: 'shortlisted', label: applicantStageLabels.shortlisted },
  { key: 'declined', label: applicantStageLabels.declined },
] as const;
export type ApplicantFilterKey = (typeof applicantFilters)[number]['key'];
export function isApplicantFilter(value: string | undefined): value is ApplicantFilterKey {
  return applicantFilters.some((filter) => filter.key === value);
}

export const applicantSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  headline: z.string(),
  /** City level only. */
  location: z.string(),
  /** Set when the applicant has a public profile that can be opened. */
  profileId: z.string().nullable(),
  stage: applicantStageSchema,
  appliedAt: z.iso.datetime(),
  /** How many notes the team has left. */
  notes: z.number().int().min(0),
});
export type ApplicantSummary = z.infer<typeof applicantSummarySchema>;

const reviewContext = {
  viewer: z.object({ name: z.string() }),
  organization: z.object({ id: z.string(), name: z.string(), verified: z.boolean() }),
  /** The seat the viewer really holds. */
  seat: seatRoleSchema,
  /** The seat this response was prepared for (a demonstration viewpoint). */
  viewingAs: seatRoleSchema,
  permissions: z.array(seatPermissionSchema),
  listing: z.object({
    id: z.string(),
    /** Set when the listing can be opened publicly. */
    opportunityId: z.string().nullable(),
    title: z.string(),
    kind: opportunityKindSchema,
    state: listingStateSchema,
    deadline: z.iso.date().optional(),
  }),
  synthetic: z.literal(true),
};

export const applicantBoardSchema = z
  .object({ ...reviewContext, applicants: z.array(applicantSummarySchema) })
  .meta({ id: 'ApplicantBoard' });
export type ApplicantBoard = z.infer<typeof applicantBoardSchema>;

export const applicantDetailSchema = z
  .object({
    ...reviewContext,
    applicant: applicantSummarySchema,
    /** What the applicant chose to send. Files are never included here, only what was sent. */
    materials: z.array(
      z.object({
        label: z.string(),
        kind: materialKindSchema,
        provided: z.boolean(),
        /** True when it is the applicant's own original creative work. */
        originalWork: z.boolean(),
      }),
    ),
    answers: z.array(z.object({ question: z.string(), answer: z.string() })),
    /** The applicant's note to the reviewer, if they wrote one. */
    note: z.string(),
    /** The terms the applicant saw before sending. They bind the organization. */
    rightsNotice: z.string(),
    teamNotes: z.array(
      z.object({
        id: z.string(),
        author: z.string(),
        role: seatRoleSchema,
        at: z.iso.datetime(),
        body: z.string(),
      }),
    ),
  })
  .meta({ id: 'ApplicantDetail' });
export type ApplicantDetail = z.infer<typeof applicantDetailSchema>;

export function filterApplicants<T extends { stage: ApplicantStage }>(
  applicants: readonly T[],
  filter: ApplicantFilterKey,
): T[] {
  return filter === 'all' ? [...applicants] : applicants.filter((a) => a.stage === filter);
}

export function applicantStageCounts(
  applicants: readonly { stage: ApplicantStage }[],
): Record<ApplicantFilterKey, number> {
  const counts = { all: applicants.length, new: 0, reviewed: 0, shortlisted: 0, declined: 0 };
  for (const applicant of applicants) counts[applicant.stage] += 1;
  return counts;
}

/** The same three numbers the workspace dashboard shows, counted from the applicants. */
export function applicantNumbers(applicants: readonly { stage: ApplicantStage }[]) {
  const counts = applicantStageCounts(applicants);
  return { total: counts.all, unreviewed: counts.new, shortlisted: counts.shortlisted };
}

export interface ApplicantRuling {
  canDecide: boolean;
  canMessage: boolean;
  /** What this seat may do with applications, in words. */
  note: string;
}

/** What a seat may do with an application. Every seat that can read may add notes. */
export function applicantRuling(role: SeatRole): ApplicantRuling {
  const canDecide = seatCan(role, 'applicants.decide');
  const canMessage = seatCan(role, 'candidates.message');
  const label = seatRoleLabel(role);
  if (canDecide && canMessage) {
    return {
      canDecide,
      canMessage,
      note: `A ${label} seat may shortlist, decline and message applicants.`,
    };
  }
  return {
    canDecide,
    canMessage,
    note: `A ${label} seat reads applications and adds notes for the team. A Recruiter, Admin or Owner decides and contacts applicants.`,
  };
}
