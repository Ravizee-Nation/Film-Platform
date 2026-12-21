import { z } from 'zod';
import type { ApplicantStage } from './applicants';
import {
  aSeat,
  listingStateSchema,
  seatCan,
  seatPermissionSchema,
  seatRoleSchema,
  type SeatRole,
} from './workspace';

/**
 * Workspace reports: counts about an organization's own listings. Shared by the
 * API and web.
 *
 * A report holds numbers only. It never names an applicant and never breaks
 * applicants down by any personal characteristic, so it cannot be used to
 * profile people.
 */
export const listingReportSchema = z.object({
  listingId: z.string().min(1),
  title: z.string(),
  state: listingStateSchema,
  applications: z.number().int().min(0),
  /** Applications nobody has looked at yet. */
  awaiting: z.number().int().min(0),
  reviewed: z.number().int().min(0),
  shortlisted: z.number().int().min(0),
  declined: z.number().int().min(0),
});
export type ListingReport = z.infer<typeof listingReportSchema>;

const figures = {
  applications: z.number().int().min(0),
  awaiting: z.number().int().min(0),
  reviewed: z.number().int().min(0),
  shortlisted: z.number().int().min(0),
  declined: z.number().int().min(0),
};

export const workspaceReportSchema = z
  .object({
    viewer: z.object({ name: z.string() }),
    organization: z.object({ id: z.string(), name: z.string(), verified: z.boolean() }),
    seat: seatRoleSchema,
    viewingAs: seatRoleSchema,
    permissions: z.array(seatPermissionSchema),
    synthetic: z.literal(true),
    generatedAt: z.iso.datetime(),
    totals: z.object({ listings: z.number().int().min(0), ...figures }),
    listings: z.array(listingReportSchema),
  })
  .meta({ id: 'WorkspaceReport' });
export type WorkspaceReport = z.infer<typeof workspaceReportSchema>;

type Figures = Pick<
  ListingReport,
  'applications' | 'awaiting' | 'reviewed' | 'shortlisted' | 'declined'
>;

/** One listing's numbers, counted from its applicants' stages. */
export function listingFigures(applicants: readonly { stage: ApplicantStage }[]): Figures {
  const count = (stage: ApplicantStage) =>
    applicants.filter((applicant) => applicant.stage === stage).length;
  return {
    applications: applicants.length,
    awaiting: count('new'),
    reviewed: count('reviewed'),
    shortlisted: count('shortlisted'),
    declined: count('declined'),
  };
}

/** The organization's totals: the sum of its listings' numbers. */
export function reportTotals(listings: readonly Figures[]): WorkspaceReport['totals'] {
  const sum = (key: keyof Figures) => listings.reduce((total, row) => total + row[key], 0);
  return {
    listings: listings.length,
    applications: sum('applications'),
    awaiting: sum('awaiting'),
    reviewed: sum('reviewed'),
    shortlisted: sum('shortlisted'),
    declined: sum('declined'),
  };
}

/** The share of applications somebody has looked at, as a whole percentage. Null with none. */
export function lookedAtShare(row: Pick<Figures, 'applications' | 'awaiting'>): number | null {
  if (row.applications === 0) return null;
  return Math.round(((row.applications - row.awaiting) / row.applications) * 100);
}

export interface ReportRuling {
  canRead: boolean;
  note: string;
}

export function reportRuling(role: SeatRole): ReportRuling {
  return seatCan(role, 'reports.read')
    ? {
        canRead: true,
        note: `${aSeat(role)} reads the organization’s reports. Reports hold counts only and never name an applicant.`,
      }
    : {
        canRead: false,
        note: `${aSeat(role)} does not include reports. An Admin or Owner reads them.`,
      };
}
