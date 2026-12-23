import { z } from 'zod';
import { formatDate } from './opportunities';
import { projectStageSchema } from './directory';

/**
 * The investor and project-partnership experience: permission-controlled discovery,
 * pitch access requests, a view-only document room, and introductions.
 *
 * What it is not: it carries no amounts, terms, valuations or offers; nothing can be
 * bought, pledged or paid; and it is not an offer of securities. Whether any of it
 * may open, and to whom, waits on legal and regulatory review (decision D12). Every
 * rule here is re-checked by the server; nothing in a client grants access.
 */

export const INVESTOR_NOTICE =
  'Demonstration. The people, organizations and projects are fictional. The platform does not offer investments or handle money, and nothing here is an offer. This area is closed until its legal review is complete.';

export const investorStatusStates = ['not_requested', 'pending', 'approved', 'denied'] as const;
export type InvestorStatusState = (typeof investorStatusStates)[number];
export const investorStatusLabels: Record<InvestorStatusState, string> = {
  not_requested: 'Not requested',
  pending: 'Waiting for the agency',
  approved: 'Approved by the agency',
  denied: 'Not approved',
};

/** What a project is open to. Kinds of partner only; never an amount or a term. */
export const partnershipKinds = [
  'Financing partner',
  'Co-production partner',
  'Sponsor',
  'Distribution partner',
] as const;

export const pitchAccessStates = ['none', 'requested', 'granted', 'declined', 'expired'] as const;
export type PitchAccessState = (typeof pitchAccessStates)[number];
export const pitchAccessLabels: Record<PitchAccessState, string> = {
  none: 'Not requested',
  requested: 'Waiting for the owner',
  granted: 'Access granted',
  declined: 'Declined by the owner',
  expired: 'Access ended',
};

const accessSchema = z.object({
  state: z.enum(pitchAccessStates),
  /** When granted access ends. Date only. */
  expiresOn: z.iso.date().optional(),
});

const pitchProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  format: z.string(),
  stage: projectStageSchema,
  logline: z.string(),
  ownerName: z.string(),
  location: z.string(),
  openTo: z.array(z.enum(partnershipKinds)),
  access: accessSchema,
  saved: z.boolean(),
});
export type PitchProject = z.infer<typeof pitchProjectSchema>;

const accessRequestSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  projectTitle: z.string(),
  status: z.enum(['requested', 'granted', 'declined', 'expired']),
  requestedAt: z.iso.datetime(),
  decidedAt: z.iso.datetime().optional(),
  /** The owner's reply, if they wrote one. */
  reply: z.string().optional(),
});

export const introductionStates = ['requested', 'accepted', 'declined'] as const;
export const introductionLabels: Record<(typeof introductionStates)[number], string> = {
  requested: 'Waiting for a reply',
  accepted: 'Accepted: a conversation is open',
  declined: 'Declined',
};
const introductionSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  projectTitle: z.string(),
  to: z.string(),
  status: z.enum(introductionStates),
  requestedAt: z.iso.datetime(),
  /** A reminder the investor wrote for themselves. */
  followUp: z.string().optional(),
});

export const investorOverviewSchema = z
  .object({
    viewer: z.object({ name: z.string(), organization: z.string() }),
    status: z.object({
      state: z.enum(investorStatusStates),
      decidedAt: z.iso.datetime().optional(),
    }),
    projects: z.array(pitchProjectSchema),
    requests: z.array(accessRequestSchema),
    introductions: z.array(introductionSchema),
    demo: z.literal(true),
  })
  .meta({ id: 'InvestorOverview' });
export type InvestorOverview = z.infer<typeof investorOverviewSchema>;

export const roomDocumentKinds = [
  'Pitch deck',
  'Treatment',
  'Script',
  'Schedule',
  'Team biographies',
] as const;

export const investorProjectSchema = z
  .object({
    project: pitchProjectSchema,
    /** The pitch summary the owner wrote for approved viewers. */
    summary: z.string(),
    team: z.array(z.object({ name: z.string(), role: z.string() })),
    /**
     * The document room. Null unless access is granted: without access the response
     * holds no document names, kinds or counts.
     */
    room: z
      .object({
        documents: z.array(
          z.object({
            id: z.string(),
            label: z.string(),
            kind: z.enum(roomDocumentKinds),
            pages: z.number().int().positive(),
            addedOn: z.iso.date(),
          }),
        ),
      })
      .nullable(),
    demo: z.literal(true),
  })
  .meta({ id: 'InvestorProject' });
export type InvestorProject = z.infer<typeof investorProjectSchema>;

export const pitchRequestsSchema = z
  .object({
    viewer: z.object({ name: z.string() }),
    project: z.object({ id: z.string(), title: z.string() }),
    requests: z.array(
      z.object({
        id: z.string(),
        from: z.object({ name: z.string(), organization: z.string(), agencyApproved: z.boolean() }),
        status: z.enum(['requested', 'granted', 'declined', 'expired']),
        requestedAt: z.iso.datetime(),
        message: z.string(),
        expiresOn: z.iso.date().optional(),
      }),
    ),
    demo: z.literal(true),
  })
  .meta({ id: 'PitchRequests' });
export type PitchRequests = z.infer<typeof pitchRequestsSchema>;

/** How the document room behaves. Stated on the room and enforced by the server. */
export const roomRules = [
  'View only. Documents open on screen and cannot be downloaded.',
  'Every page carries your name and the date, so a copy can be traced.',
  'The owner sees when each document was opened.',
  'Access ends on the date shown, or sooner if the owner ends it.',
  'What you read is confidential to you. Sharing it ends your access.',
] as const;

/** What an introduction is, and is not. */
export const introductionRules = [
  'An introduction asks the owner whether they want to talk. They may decline without giving a reason.',
  'If they accept, an ordinary conversation opens in Messages.',
  'Any agreement is made between you and the owner, outside the platform, with your own advisers.',
] as const;

/** What an approved status allows. It never allows a transaction. */
export const investorStatusFacts = [
  'Approval is decided by agency staff. It is not a financial or legal qualification.',
  'It lets you see projects whose owners have opened them to partners, and ask to read their pitch.',
  'Each owner decides, project by project, whether you may read anything.',
  'It does not let you invest, pledge, pay or sign anything on the platform.',
] as const;

/** Whether the room is open on a given day: granted, and not past its end date. */
export function roomOpen(access: { state: PitchAccessState; expiresOn?: string }, today: string) {
  return access.state === 'granted' && (!access.expiresOn || access.expiresOn >= today);
}

/** One line under a project: where the viewer's access stands. */
export function accessLine(access: { state: PitchAccessState; expiresOn?: string }): string {
  if (access.state === 'granted' && access.expiresOn) {
    return `${pitchAccessLabels.granted} until ${formatDate(access.expiresOn)}`;
  }
  return pitchAccessLabels[access.state];
}

/** Requests the owner has not answered, oldest first. */
export function waitingRequests<T extends { status: string; requestedAt: string }>(
  requests: readonly T[],
): T[] {
  return requests
    .filter((request) => request.status === 'requested')
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
}

/**
 * Words and symbols that must never appear in investor data: anything that reads as
 * an amount, a term or an offer. Tests run this over every sample payload.
 */
export const INVESTMENT_OFFER_PATTERN =
  /[$£€%]|\b(invest now|buy|shares?|equity|securit(?:y|ies)|returns? on|financial returns?|investment returns?|roi|valuation|dividends?|escrow|fundrais\w*|pledge[sd]?|stake|per cent|percent)\b/i;
