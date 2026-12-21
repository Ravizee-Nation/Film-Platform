// SYNTHETIC DEMONSTRATION CONTENT. One fictional person's seats in two invented
// organizations, with their listings, verification and teams. Served only when
// DEMO_CONTENT is on (never in production).
//
// Published and closed listings are the same ones Opportunities shows; the
// organizations are the ones in demo/directory.ts; Asante Films is waiting in the
// agency's verification queue in demo/admin.ts.
import {
  seatCan,
  seatRolePermissions,
  type ListingState,
  type OpportunityKind,
  type SeatRole,
  type Workspace,
  type WorkspaceListing,
  type WorkspaceMembership,
  type WorkspaceSeat,
  type WorkspaceVerification,
} from '@film/domain';
import { DEMO_ORGANIZATIONS } from './directory';
import { demoOpportunities } from './opportunities';

export const DEMO_WORKSPACE_VIEWER = { name: 'Maya Collins' };

type Applicants = NonNullable<WorkspaceListing['applicants']>;
type Unpublished = {
  id: string;
  title: string;
  kind: OpportunityKind;
  state: Extract<ListingState, 'draft' | 'in_review'>;
  updatedHoursAgo: number;
};
type DemoWorkspace = {
  organizationId: string;
  seat: SeatRole;
  seatLimit: number;
  seats: Omit<WorkspaceSeat, 'you'>[];
  verification: Omit<WorkspaceVerification, 'submittedAt' | 'decidedAt'> & {
    submittedHoursAgo?: number;
    decidedHoursAgo?: number;
  };
  /** Applicant numbers for published and closed listings, by opportunity id. */
  applicants: Record<string, Applicants>;
  unpublished: Unpublished[];
};

const NONE: Applicants = { total: 0, unreviewed: 0, shortlisted: 0 };
const requirements = (provided: [boolean, boolean, boolean, boolean]) =>
  [
    'Registered company or sole-trader details',
    'A work email address on the organization’s own domain',
    'Two credits or references the agency can confirm',
    'A named person responsible for listings',
  ].map((label, index) => ({ label, provided: provided[index]! }));

const workspaces: DemoWorkspace[] = [
  {
    organizationId: 'org-harbor-lane',
    seat: 'admin',
    seatLimit: 5,
    seats: [
      { id: 'seat-ruth', name: 'Ruth Adeyemi', role: 'owner', status: 'active' },
      { id: 'seat-maya', name: DEMO_WORKSPACE_VIEWER.name, role: 'admin', status: 'active' },
      { id: 'seat-ben', name: 'Ben Foster', role: 'recruiter', status: 'active' },
      { id: 'seat-isha', name: 'Isha Patel', role: 'reviewer', status: 'active' },
      { id: 'seat-invite-1', name: 'Invitation sent', role: 'recruiter', status: 'invited' },
    ],
    verification: {
      state: 'verified',
      submittedHoursAgo: 24 * 96,
      decidedHoursAgo: 24 * 94,
      requirements: requirements([true, true, true, true]),
      note: 'Verified by the agency. Verification is reviewed again if the organization’s details change.',
    },
    applicants: {
      'opp-salt-road-mara': { total: 42, unreviewed: 9, shortlisted: 6 },
      'opp-harbor-open-day': { total: 118, unreviewed: 31, shortlisted: 12 },
      'opp-ballroom': { total: 27, unreviewed: 27, shortlisted: 0 },
      'opp-casting-assistant': { total: 64, unreviewed: 5, shortlisted: 4 },
      'opp-harbor-voices-closed': { total: 53, unreviewed: 0, shortlisted: 8 },
    },
    unpublished: [
      {
        id: 'lst-harbor-series-three',
        title: 'Supporting cast for a returning drama, series three',
        kind: 'casting_call',
        state: 'draft',
        updatedHoursAgo: 5,
      },
      {
        id: 'lst-harbor-market-scene',
        title: 'Background artists for a market scene',
        kind: 'casting_call',
        state: 'in_review',
        updatedHoursAgo: 20,
      },
    ],
  },
  {
    organizationId: 'org-asante-films',
    seat: 'reviewer',
    seatLimit: 3,
    seats: [
      { id: 'seat-kofi', name: 'Kofi Asante', role: 'owner', status: 'active' },
      {
        id: 'seat-maya-asante',
        name: DEMO_WORKSPACE_VIEWER.name,
        role: 'reviewer',
        status: 'active',
      },
    ],
    verification: {
      state: 'pending',
      submittedHoursAgo: 3,
      requirements: requirements([true, true, false, true]),
      note: 'With the agency. Most decisions are made within 48 hours. Until then the organization can ask for collaborators but cannot publish jobs, casting calls or calls for work.',
    },
    applicants: { 'opp-asante-two-chairs': { total: 11, unreviewed: 7, shortlisted: 1 } },
    unpublished: [
      {
        id: 'lst-asante-runner',
        title: 'Runner for a two-day documentary shoot',
        kind: 'crew_job',
        state: 'draft',
        updatedHoursAgo: 30,
      },
    ],
  },
];

const organizationOf = (id: string) => {
  const { name, kind, location, about, verified } = DEMO_ORGANIZATIONS.find(
    (organization) => organization.id === id,
  )!;
  return { id, name, kind, location, about, verified };
};
const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

/** The organizations the fictional viewer holds a seat in. */
export function demoMemberships(): WorkspaceMembership[] {
  return workspaces.map((workspace) => ({
    organization: organizationOf(workspace.organizationId),
    seat: workspace.seat,
    synthetic: true,
  }));
}

/**
 * One organization's workspace, prepared for a seat. Anything the seat may not
 * see is left out here, on the server: the apps never receive it. Returns
 * undefined for an organization the viewer holds no seat in.
 */
export function demoWorkspace(
  organizationId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): Workspace | undefined {
  const workspace = workspaces.find((candidate) => candidate.organizationId === organizationId);
  if (!workspace) return undefined;
  const role = viewingAs ?? workspace.seat;
  const withApplicants = seatCan(role, 'applicants.read');

  const published: WorkspaceListing[] = demoOpportunities(now)
    .filter((listing) => listing.organization.id === organizationId)
    .map((listing) => ({
      id: listing.id,
      opportunityId: listing.id,
      title: listing.title,
      kind: listing.kind,
      state: listing.status === 'closed' ? 'closed' : 'published',
      ...(listing.deadline ? { deadline: listing.deadline } : {}),
      updatedAt: `${listing.postedAt}T09:00:00.000Z`,
      applicants: withApplicants ? (workspace.applicants[listing.id] ?? NONE) : null,
    }));
  const unpublished: WorkspaceListing[] = workspace.unpublished.map((listing) => ({
    id: listing.id,
    opportunityId: null,
    title: listing.title,
    kind: listing.kind,
    state: listing.state,
    updatedAt: ago(now, listing.updatedHoursAgo),
    applicants: withApplicants ? NONE : null,
  }));

  const { submittedHoursAgo, decidedHoursAgo, ...verification } = workspace.verification;
  return {
    viewer: DEMO_WORKSPACE_VIEWER,
    organization: organizationOf(organizationId),
    seat: workspace.seat,
    viewingAs: role,
    permissions: [...seatRolePermissions[role]],
    listings: [...unpublished, ...published],
    verification: seatCan(role, 'verification.read')
      ? {
          ...verification,
          ...(submittedHoursAgo === undefined ? {} : { submittedAt: ago(now, submittedHoursAgo) }),
          ...(decidedHoursAgo === undefined ? {} : { decidedAt: ago(now, decidedHoursAgo) }),
        }
      : null,
    team: seatCan(role, 'team.read')
      ? {
          seatLimit: workspace.seatLimit,
          seats: workspace.seats.map((seat) => ({
            ...seat,
            you: seat.name === DEMO_WORKSPACE_VIEWER.name,
          })),
        }
      : null,
    synthetic: true,
  };
}
