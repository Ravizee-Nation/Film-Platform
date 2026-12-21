// SYNTHETIC DEMONSTRATION CONTENT. One fictional person's seats in two invented
// organizations, with their listings, verification and teams. Served only when
// DEMO_CONTENT is on (never in production).
//
// Published and closed listings are the same ones Opportunities shows; the
// organizations are the ones in demo/directory.ts; Asante Films is waiting in the
// agency's verification queue in demo/admin.ts.
import {
  applicantNumbers,
  listingFigures,
  messagePreview,
  reportTotals,
  seatCan,
  seatRolePermissions,
  type ListingState,
  type OpportunityKind,
  type ApplicantBoard,
  type ApplicantDetail,
  type OpportunityDetail,
  type OrganizationInbox,
  type OrganizationThread,
  type ThreadMessage,
  type ThreadStatus,
  type ThreadSummary,
  type WorkspaceReport,
  type SeatRole,
  type ShortlistDetail,
  type ShortlistEntry,
  type Shortlists,
  type ShortlistSummary,
  type Workspace,
  type WorkspaceListing,
  type WorkspaceMembership,
  type WorkspaceSeat,
  type WorkspaceVerification,
} from '@film/domain';
import { demoApplicants, demoApplication } from './applicants';
import { DEMO_ORGANIZATIONS, DEMO_PEOPLE } from './directory';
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
  /** People gathered from talent search, by public profile id. */
  pools: { id: string; name: string; profileIds: string[]; updatedHoursAgo: number }[];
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
      'opp-salt-road-mara': { total: 24, unreviewed: 9, shortlisted: 4 },
      'opp-harbor-open-day': { total: 38, unreviewed: 11, shortlisted: 6 },
      'opp-ballroom': { total: 14, unreviewed: 14, shortlisted: 0 },
      'opp-casting-assistant': { total: 19, unreviewed: 5, shortlisted: 3 },
      'opp-harbor-voices-closed': { total: 21, unreviewed: 0, shortlisted: 5 },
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
    pools: [
      {
        id: 'sl-harbor-new-voices',
        name: 'New voices to watch',
        profileIds: ['mem-amara', 'mem-jordan', 'mem-priya', 'mem-elif'],
        updatedHoursAgo: 26,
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
    pools: [],
  },
];

const organizationOf = (id: string) => {
  const { name, kind, location, about, verified } = DEMO_ORGANIZATIONS.find(
    (organization) => organization.id === id,
  )!;
  return { id, name, kind, location, about, verified };
};
const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

/** The people in an organization who review applications and leave notes. */
const reviewersOf = (workspace: DemoWorkspace) =>
  workspace.seats
    .filter((seat) => seat.status === 'active' && seat.name !== DEMO_WORKSPACE_VIEWER.name)
    .map(({ name, role }) => ({ name, role }));
const applicantsOf = (workspace: DemoWorkspace, listing: OpportunityDetail, now: Date) =>
  demoApplicants(listing, workspace.applicants[listing.id] ?? NONE, reviewersOf(workspace), now);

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
      // Counted from the same applicants the review board lists.
      applicants: withApplicants ? applicantNumbers(applicantsOf(workspace, listing, now)) : null,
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

type ReviewContext = Omit<ApplicantBoard, 'applicants'>;

/**
 * The listing a review screen is about, with who is looking. Undefined for an
 * organization the viewer holds no seat in, a listing that is not that
 * organization's, or a seat that may not read applications.
 */
function reviewContext(
  organizationId: string,
  listingId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
) {
  const workspace = workspaces.find((candidate) => candidate.organizationId === organizationId);
  if (!workspace) return undefined;
  const role = viewingAs ?? workspace.seat;
  if (!seatCan(role, 'applicants.read')) return undefined;
  const { id, name, verified } = organizationOf(organizationId);
  const base = {
    viewer: DEMO_WORKSPACE_VIEWER,
    organization: { id, name, verified },
    seat: workspace.seat,
    viewingAs: role,
    permissions: [...seatRolePermissions[role]],
    synthetic: true as const,
  };
  const draft = workspace.unpublished.find((listing) => listing.id === listingId);
  if (draft) {
    const context: ReviewContext = {
      ...base,
      listing: {
        id: draft.id,
        opportunityId: null,
        title: draft.title,
        kind: draft.kind,
        state: draft.state,
      },
    };
    return { context, workspace, listing: undefined };
  }
  const listing = demoOpportunities(now).find(
    (candidate) => candidate.id === listingId && candidate.organization.id === organizationId,
  );
  if (!listing) return undefined;
  const context: ReviewContext = {
    ...base,
    listing: {
      id: listing.id,
      opportunityId: listing.id,
      title: listing.title,
      kind: listing.kind,
      state: listing.status === 'closed' ? 'closed' : 'published',
      ...(listing.deadline ? { deadline: listing.deadline } : {}),
    },
  };
  return { context, workspace, listing };
}

/** Everyone who applied to one listing. A listing that was never published has nobody. */
export function demoApplicantBoard(
  organizationId: string,
  listingId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): ApplicantBoard | undefined {
  const found = reviewContext(organizationId, listingId, viewingAs, now);
  if (!found) return undefined;
  const applicants = found.listing ? applicantsOf(found.workspace, found.listing, now) : [];
  return {
    ...found.context,
    applicants: applicants.map(({ index: _index, ...applicant }) => applicant),
  };
}

/** One application: what that person sent to that listing, and the team's notes on it. */
export function demoApplicantDetail(
  organizationId: string,
  listingId: string,
  applicantId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): ApplicantDetail | undefined {
  const found = reviewContext(organizationId, listingId, viewingAs, now);
  if (!found?.listing) return undefined;
  const generated = applicantsOf(found.workspace, found.listing, now).find(
    (applicant) => applicant.id === applicantId,
  );
  if (!generated) return undefined;
  const { index: _index, ...applicant } = generated;
  return {
    ...found.context,
    applicant,
    ...demoApplication(found.listing, generated, reviewersOf(found.workspace), now),
  };
}

const shortlistContextOf = (workspace: DemoWorkspace, role: SeatRole) => {
  const { id, name, verified } = organizationOf(workspace.organizationId);
  return {
    viewer: DEMO_WORKSPACE_VIEWER,
    organization: { id, name, verified },
    seat: workspace.seat,
    viewingAs: role,
    permissions: [...seatRolePermissions[role]],
    synthetic: true as const,
  };
};

/** Every shortlist of one organization with its entries, built from the same applicants the review board lists. */
function shortlistsOf(workspace: DemoWorkspace, now: Date) {
  const reviewers = reviewersOf(workspace);
  const recruiter = reviewers.find((reviewer) => reviewer.role !== 'reviewer') ?? reviewers[0]!;
  const fromListings = demoOpportunities(now)
    .filter((listing) => listing.organization.id === workspace.organizationId)
    .map((listing) => {
      const entries: ShortlistEntry[] = applicantsOf(workspace, listing, now)
        .filter((applicant) => applicant.stage === 'shortlisted')
        .map((applicant) => ({
          id: `${listing.id}-${applicant.id}`,
          name: applicant.name,
          headline: applicant.headline,
          location: applicant.location,
          profileId: applicant.profileId,
          application: { listingId: listing.id, applicantId: applicant.id },
          addedBy: recruiter.name,
          addedAt: ago(now, 4 + applicant.index),
          notes: applicant.notes,
        }));
      return { id: `sl-${listing.id}`, name: listing.title, listing, entries };
    })
    .filter((shortlist) => shortlist.entries.length > 0)
    .map(({ id, name, listing, entries }) => ({
      summary: summaryOf(
        id,
        name,
        'listing',
        { id: listing.id, title: listing.title },
        entries,
        recruiter.name,
      ),
      entries,
    }));
  const fromSearch = workspace.pools.map((pool) => {
    const entries: ShortlistEntry[] = pool.profileIds.map((profileId, index) => {
      const person = DEMO_PEOPLE.find((candidate) => candidate.id === profileId)!;
      return {
        id: `${pool.id}-${profileId}`,
        name: person.name,
        headline: person.headline,
        location: person.location,
        profileId,
        application: null,
        addedBy: recruiter.name,
        addedAt: ago(now, pool.updatedHoursAgo + index * 20),
        notes: 0,
      };
    });
    return {
      summary: summaryOf(pool.id, pool.name, 'pool', null, entries, recruiter.name),
      entries,
    };
  });
  return [...fromListings, ...fromSearch];
}

function summaryOf(
  id: string,
  name: string,
  kind: ShortlistSummary['kind'],
  listing: ShortlistSummary['listing'],
  entries: readonly ShortlistEntry[],
  createdBy: string,
): ShortlistSummary {
  return {
    id,
    name,
    kind,
    listing,
    entries: entries.length,
    profileIds: entries.flatMap((entry) => (entry.profileId ? [entry.profileId] : [])),
    createdBy,
    updatedAt: entries
      .map((entry) => entry.addedAt)
      .sort()
      .at(-1)!,
  };
}

const shortlistSeat = (organizationId: string, viewingAs: SeatRole | undefined) => {
  const workspace = workspaces.find((candidate) => candidate.organizationId === organizationId);
  if (!workspace) return undefined;
  const role = viewingAs ?? workspace.seat;
  // Shortlists name applicants, so they need the same permission as applications.
  return seatCan(role, 'applicants.read') ? { workspace, role } : undefined;
};

/** The organization's shortlists. Undefined when the viewer holds no seat there. */
export function demoShortlists(
  organizationId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): Shortlists | undefined {
  const found = shortlistSeat(organizationId, viewingAs);
  if (!found) return undefined;
  return {
    ...shortlistContextOf(found.workspace, found.role),
    shortlists: shortlistsOf(found.workspace, now).map((shortlist) => shortlist.summary),
  };
}

/** One shortlist with the people on it. Another organization's list is never found. */
export function demoShortlist(
  organizationId: string,
  shortlistId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): ShortlistDetail | undefined {
  const found = shortlistSeat(organizationId, viewingAs);
  const shortlist = found
    ? shortlistsOf(found.workspace, now).find((candidate) => candidate.summary.id === shortlistId)
    : undefined;
  if (!found || !shortlist) return undefined;
  return {
    ...shortlistContextOf(found.workspace, found.role),
    shortlist: shortlist.summary,
    entries: shortlist.entries,
  };
}

const messagingSeat = (organizationId: string, viewingAs: SeatRole | undefined) => {
  const workspace = workspaces.find((candidate) => candidate.organizationId === organizationId);
  if (!workspace) return undefined;
  const role = viewingAs ?? workspace.seat;
  // Conversations with candidates are for seats that may contact them.
  return seatCan(role, 'candidates.message') ? { workspace, role } : undefined;
};

const THREAD_STATUSES: ThreadStatus[] = ['needs_reply', 'waiting', 'closed'];

/**
 * Every conversation of one organization. Conversations about an application are
 * with people that listing's review board shows as shortlisted; the rest are
 * requests to people saved from talent search.
 */
function threadsOf(workspace: DemoWorkspace, now: Date) {
  const writers = reviewersOf(workspace).filter((member) =>
    seatCan(member.role, 'candidates.message'),
  );
  const organization = organizationOf(workspace.organizationId).name;
  const fromApplications = demoOpportunities(now)
    .filter((listing) => listing.organization.id === workspace.organizationId)
    .flatMap((listing) =>
      applicantsOf(workspace, listing, now)
        .filter((applicant) => applicant.stage === 'shortlisted')
        .slice(0, 2)
        .map((applicant, n) => {
          const writer = writers[(applicant.index + n) % writers.length]!;
          const status = THREAD_STATUSES[(applicant.index + n) % THREAD_STATUSES.length]!;
          const first = applicant.name.split(' ')[0]!;
          const hours = 3 + applicant.index * 2 + n * 5;
          const messages: ThreadMessage[] = [
            {
              id: 'm1',
              from: 'organization',
              author: writer.name,
              body: `Hello ${first}, thank you for applying to "${listing.title}". We would like to take your application to the next round. Are you free for a short call next week?`,
              sentAt: ago(now, hours + 30),
            },
            ...(status === 'waiting'
              ? []
              : [
                  {
                    id: 'm2',
                    from: 'person' as const,
                    author: applicant.name,
                    body: 'Thank you, that is great news. I am free on Tuesday or Thursday afternoon. Is there anything I should prepare?',
                    sentAt: ago(now, hours),
                  },
                ]),
            ...(status === 'closed'
              ? [
                  {
                    id: 'm3',
                    from: 'organization' as const,
                    author: writer.name,
                    body: 'Thursday at 2pm works. We will send the details here the day before. Nothing to prepare.',
                    sentAt: ago(now, hours - 2),
                  },
                ]
              : []),
          ];
          return thread(
            `th-${listing.id}-${applicant.id}`,
            { name: applicant.name, headline: applicant.headline, profileId: applicant.profileId },
            {
              kind: 'application',
              title: listing.title,
              listingId: listing.id,
              applicantId: applicant.id,
            },
            status,
            writer.name,
            messages,
          );
        }),
    );
  const requests = workspace.pools.flatMap((pool) =>
    pool.profileIds.slice(0, 2).map((profileId, n) => {
      const person = DEMO_PEOPLE.find((candidate) => candidate.id === profileId)!;
      const writer = writers[n % writers.length]!;
      return thread(
        `th-${pool.id}-${profileId}`,
        { name: person.name, headline: person.headline, profileId },
        { kind: 'enquiry', title: 'Introduction' },
        'request_pending',
        writer.name,
        [
          {
            id: 'm1',
            from: 'organization',
            author: writer.name,
            body: `Hello ${person.name.split(' ')[0]}, I work at ${organization}. We saw your public profile and would like to keep in touch about future casting. No reply needed if this is not for you.`,
            sentAt: ago(now, 20 + n * 26),
          },
        ],
      );
    }),
  );
  return [...fromApplications, ...requests];
}

function thread(
  id: string,
  person: ThreadSummary['person'],
  topic: ThreadSummary['topic'],
  status: ThreadStatus,
  handledBy: string,
  messages: ThreadMessage[],
) {
  const last = messages.at(-1)!;
  const summary: ThreadSummary = {
    id,
    person,
    topic,
    status,
    handledBy,
    lastMessageAt: last.sentAt,
    preview: messagePreview(last.body),
    messages: messages.length,
  };
  return { summary, messages };
}

/** The organization's conversations. Undefined with no seat, or a seat that may not contact people. */
export function demoOrganizationInbox(
  organizationId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): OrganizationInbox | undefined {
  const found = messagingSeat(organizationId, viewingAs);
  if (!found) return undefined;
  return {
    ...shortlistContextOf(found.workspace, found.role),
    threads: threadsOf(found.workspace, now).map((item) => item.summary),
  };
}

/** One conversation. Another organization's conversation is never found. */
export function demoOrganizationThread(
  organizationId: string,
  threadId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): OrganizationThread | undefined {
  const found = messagingSeat(organizationId, viewingAs);
  const item = found
    ? threadsOf(found.workspace, now).find((candidate) => candidate.summary.id === threadId)
    : undefined;
  if (!found || !item) return undefined;
  return {
    ...shortlistContextOf(found.workspace, found.role),
    thread: item.summary,
    messages: item.messages,
  };
}

/** Counts for the organization's listings. Undefined with no seat, or a seat without reports. */
export function demoWorkspaceReport(
  organizationId: string,
  viewingAs: SeatRole | undefined,
  now: Date,
): WorkspaceReport | undefined {
  const workspace = workspaces.find((candidate) => candidate.organizationId === organizationId);
  if (!workspace) return undefined;
  const role = viewingAs ?? workspace.seat;
  if (!seatCan(role, 'reports.read')) return undefined;
  const listings = demoOpportunities(now)
    .filter((listing) => listing.organization.id === organizationId)
    .map((listing) => ({
      listingId: listing.id,
      title: listing.title,
      state: listing.status === 'closed' ? ('closed' as const) : ('published' as const),
      // Counted from the same applicants the review board lists.
      ...listingFigures(applicantsOf(workspace, listing, now)),
    }));
  return {
    ...shortlistContextOf(workspace, role),
    generatedAt: now.toISOString(),
    totals: reportTotals(listings),
    listings,
  };
}
