import { z } from 'zod';
import { opportunityKindSchema, type OpportunityKind } from './opportunities';

/**
 * The partner workspace: an organization's seats, what each seat may do, and the
 * contract for the workspace screens. Pure rules shared by the API, web and mobile.
 *
 * Seats belong to one organization. Holding a seat in one organization grants
 * nothing in another, and no seat grants anything in the agency's admin
 * (see staff.ts). The API decides what a seat receives; the apps only display it.
 */

export const seatRoles = [
  {
    key: 'owner',
    label: 'Owner',
    summary: 'Everything, including the plan and removing the organization.',
  },
  {
    key: 'admin',
    label: 'Admin',
    summary: 'Runs the workspace: profile, verification, team, and publishing.',
  },
  {
    key: 'recruiter',
    label: 'Recruiter',
    summary: 'Writes listings, reviews applicants, shortlists and messages candidates.',
  },
  {
    key: 'reviewer',
    label: 'Reviewer',
    summary: 'Reads listings and applicants and adds notes. Cannot contact candidates.',
  },
] as const;
export type SeatRole = (typeof seatRoles)[number]['key'];
export const seatRoleSchema = z.enum(['owner', 'admin', 'recruiter', 'reviewer']);
export function seatRoleLabel(role: SeatRole): string {
  return seatRoles.find((candidate) => candidate.key === role)!.label;
}
export function isSeatRole(value: string | undefined): value is SeatRole {
  return seatRoles.some((role) => role.key === value);
}

export const seatPermissions = [
  'dashboard.read',
  'profile.read',
  'profile.edit',
  'verification.read',
  'verification.submit',
  'team.read',
  'team.manage',
  'listings.read',
  'listings.edit',
  'listings.publish',
  'applicants.read',
  'applicants.decide',
  'candidates.message',
  'talent.search',
  'reports.read',
  'plan.manage',
] as const;
export type SeatPermission = (typeof seatPermissions)[number];
export const seatPermissionSchema = z.enum(seatPermissions);

const without = (...excluded: SeatPermission[]) =>
  seatPermissions.filter((permission) => !excluded.includes(permission));

/** Least privilege: each seat holds only what its job needs. */
export const seatRolePermissions: Record<SeatRole, readonly SeatPermission[]> = {
  owner: seatPermissions,
  admin: without('plan.manage'),
  recruiter: [
    'dashboard.read',
    'profile.read',
    'listings.read',
    'listings.edit',
    'applicants.read',
    'applicants.decide',
    'candidates.message',
    'talent.search',
  ],
  reviewer: ['dashboard.read', 'profile.read', 'listings.read', 'applicants.read'],
};

export function seatCan(role: SeatRole, permission: SeatPermission): boolean {
  return seatRolePermissions[role].includes(permission);
}

/** The workspace's sections, in navigation order, each gated by one permission. */
export const workspaceSections = [
  { key: 'dashboard', label: 'Dashboard', permission: 'dashboard.read' },
  { key: 'listings', label: 'Listings', permission: 'listings.read' },
  { key: 'shortlists', label: 'Shortlists', permission: 'applicants.read' },
  { key: 'talent', label: 'Talent search', permission: 'talent.search' },
  { key: 'inbox', label: 'Inbox', permission: 'candidates.message' },
  { key: 'reports', label: 'Reports', permission: 'reports.read' },
  { key: 'profile', label: 'Organization profile', permission: 'profile.read' },
  { key: 'verification', label: 'Verification', permission: 'verification.read' },
  { key: 'team', label: 'Team and seats', permission: 'team.read' },
  { key: 'plan', label: 'Plan and sign-in', permission: 'plan.manage' },
] as const satisfies readonly { key: string; label: string; permission: SeatPermission }[];
export type WorkspaceSectionKey = (typeof workspaceSections)[number]['key'];
export function isWorkspaceSection(value: string): value is WorkspaceSectionKey {
  return workspaceSections.some((section) => section.key === value);
}
export function sectionsFor(role: SeatRole) {
  return workspaceSections.filter((section) => seatCan(role, section.permission));
}

export const verificationStates = [
  'not_submitted',
  'pending',
  'changes_requested',
  'verified',
  'denied',
] as const;
export const verificationStateSchema = z.enum(verificationStates);
export type VerificationState = z.infer<typeof verificationStateSchema>;
export const verificationStateLabels: Record<VerificationState, string> = {
  not_submitted: 'Not submitted',
  pending: 'Pending review',
  changes_requested: 'Changes requested',
  verified: 'Verified',
  denied: 'Not verified',
};

export const listingStates = ['draft', 'in_review', 'published', 'closed'] as const;
export const listingStateSchema = z.enum(listingStates);
export type ListingState = z.infer<typeof listingStateSchema>;
export const listingStateLabels: Record<ListingState, string> = {
  draft: 'Draft',
  in_review: 'With the agency for approval',
  published: 'Published',
  closed: 'Closed',
};

/**
 * Kinds an organization may publish before it is verified. Asking for
 * collaborators is something any member can do; hiring, casting and calls for
 * work need a verified organization.
 */
export const UNVERIFIED_PUBLISHABLE_KINDS: readonly OpportunityKind[] = ['collaboration'];

export interface ListingRuling {
  canEdit: boolean;
  canSubmit: boolean;
  /** Why the listing cannot be sent for approval, or what happens when it is. */
  note: string;
}

/**
 * What a seat may do with a listing. Every listing is approved by the agency
 * before it is published; nobody in an organization publishes directly.
 */
export function listingRuling(
  listing: { state: ListingState; kind: OpportunityKind },
  role: SeatRole,
  verified: boolean,
): ListingRuling {
  const canEdit =
    seatCan(role, 'listings.edit') && (listing.state === 'draft' || listing.state === 'published');
  if (listing.state === 'in_review') {
    return {
      canEdit: false,
      canSubmit: false,
      note: 'With the agency for approval. It cannot be changed until a decision is made.',
    };
  }
  if (listing.state === 'closed') {
    return { canEdit: false, canSubmit: false, note: 'Closed. Applicants can still be reviewed.' };
  }
  if (listing.state === 'published') {
    return {
      canEdit,
      canSubmit: false,
      note: canEdit
        ? 'Published. Changes go back to the agency for approval.'
        : 'Published. Your seat cannot change listings.',
    };
  }
  if (!verified && !UNVERIFIED_PUBLISHABLE_KINDS.includes(listing.kind)) {
    return {
      canEdit,
      canSubmit: false,
      note: 'Cannot be sent for approval until the organization is verified.',
    };
  }
  if (!seatCan(role, 'listings.publish')) {
    return {
      canEdit,
      canSubmit: false,
      note: 'An Admin or Owner sends listings to the agency for approval.',
    };
  }
  return { canEdit, canSubmit: true, note: 'Ready to send to the agency for approval.' };
}

const organizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.string(),
  location: z.string(),
  about: z.string(),
  verified: z.boolean(),
});

export const membershipSchema = z
  .object({ organization: organizationSchema, seat: seatRoleSchema, synthetic: z.literal(true) })
  .meta({ id: 'WorkspaceMembership' });
export type WorkspaceMembership = z.infer<typeof membershipSchema>;

export const membershipsResponseSchema = z
  .object({
    /** The fictional person whose seats these are. */
    viewer: z.object({ name: z.string() }),
    memberships: z.array(membershipSchema),
  })
  .meta({ id: 'WorkspaceMemberships' });
export type WorkspaceMemberships = z.infer<typeof membershipsResponseSchema>;

export const workspaceListingSchema = z.object({
  id: z.string(),
  /** Set when the listing can be opened publicly. */
  opportunityId: z.string().nullable(),
  title: z.string(),
  kind: opportunityKindSchema,
  state: listingStateSchema,
  deadline: z.iso.date().optional(),
  updatedAt: z.iso.datetime(),
  /** Null when the seat may not see applicants. */
  applicants: z
    .object({
      total: z.number().int().min(0),
      unreviewed: z.number().int().min(0),
      shortlisted: z.number().int().min(0),
    })
    .nullable(),
});
export type WorkspaceListing = z.infer<typeof workspaceListingSchema>;

export const verificationSchema = z.object({
  state: verificationStateSchema,
  submittedAt: z.iso.datetime().optional(),
  decidedAt: z.iso.datetime().optional(),
  /** What the agency asks for, and whether the organization has provided it. */
  requirements: z.array(z.object({ label: z.string(), provided: z.boolean() })),
  note: z.string(),
});
export type WorkspaceVerification = z.infer<typeof verificationSchema>;

export const seatSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: seatRoleSchema,
  status: z.enum(['active', 'invited']),
  /** True for the person viewing. */
  you: z.boolean(),
});
export type WorkspaceSeat = z.infer<typeof seatSchema>;

export const workspaceSchema = z
  .object({
    viewer: z.object({ name: z.string() }),
    organization: organizationSchema,
    /** The seat the viewer really holds here. */
    seat: seatRoleSchema,
    /** The seat this response was prepared for (a demonstration viewpoint). */
    viewingAs: seatRoleSchema,
    permissions: z.array(seatPermissionSchema),
    listings: z.array(workspaceListingSchema),
    /** Null when the seat may not see it. */
    verification: verificationSchema.nullable(),
    /** Null when the seat may not see it. */
    team: z.object({ seats: z.array(seatSchema), seatLimit: z.number().int().min(1) }).nullable(),
    synthetic: z.literal(true),
  })
  .meta({ id: 'Workspace' });
export type Workspace = z.infer<typeof workspaceSchema>;

export const workspaceQuerySchema = z.object({ as: seatRoleSchema.optional() });

export interface WorkspaceSummary {
  published: number;
  drafts: number;
  inReview: number;
  closed: number;
  /** Null when the seat may not see applicants. */
  unreviewed: number | null;
  shortlisted: number | null;
}

/** The dashboard's numbers, counted from the listings the seat received. */
export function summarizeWorkspace(listings: readonly WorkspaceListing[]): WorkspaceSummary {
  const count = (state: ListingState) => listings.filter((l) => l.state === state).length;
  const visible = listings.every((listing) => listing.applicants !== null);
  const sum = (pick: (a: NonNullable<WorkspaceListing['applicants']>) => number) =>
    visible ? listings.reduce((total, l) => total + pick(l.applicants!), 0) : null;
  return {
    published: count('published'),
    drafts: count('draft'),
    inReview: count('in_review'),
    closed: count('closed'),
    unreviewed: sum((a) => a.unreviewed),
    shortlisted: sum((a) => a.shortlisted),
  };
}

/** How many seats are taken (active and invited both hold a seat) and how many remain. */
export function seatUsage(team: { seats: readonly unknown[]; seatLimit: number }) {
  const used = team.seats.length;
  return { used, limit: team.seatLimit, remaining: Math.max(0, team.seatLimit - used) };
}

/** "An Admin seat", "A Recruiter seat": the seat named with the right article. */
export function aSeat(role: SeatRole): string {
  const label = seatRoleLabel(role);
  return `${/^[AEIOU]/.test(label) ? 'An' : 'A'} ${label} seat`;
}
