import type { ApiClient, ApiSchemas } from './client';
import type { paths } from './schema';

export * from './client';

export type FeedPage = ApiSchemas['FeedResponse'];
export type FeedItem = ApiSchemas['FeedItem'];
export type FeedQuery = NonNullable<paths['/v1/feed']['get']['parameters']['query']>;
export type FeedPageResult = { ok: true; page: FeedPage } | { ok: false };

/** Fetches one page of the Home feed. Never throws: failures return `{ ok: false }`. */
export async function fetchFeedPage(
  client: ApiClient,
  query: FeedQuery = {},
  signal?: AbortSignal,
): Promise<FeedPageResult> {
  try {
    const { data } = await client.GET('/v1/feed', { params: { query }, signal });
    return data ? { ok: true, page: data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export type FeedItemDetail = ApiSchemas['FeedItemDetail'];
export type FeedItemResult =
  { ok: true; detail: FeedItemDetail } | { ok: false; reason: 'not_found' | 'unavailable' };

/** Loads one feed item with its latest comments. Never throws. */
export async function fetchFeedItem(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<FeedItemResult> {
  try {
    const { data, response } = await client.GET('/v1/feed/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, detail: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type MyApplications = ApiSchemas['MyApplications'];
export type MyApplicationSummary = MyApplications['items'][number];
export type MyApplicationDetail = ApiSchemas['MyApplicationDetail'];
type NotLoaded = { ok: false; reason: 'not_found' | 'unavailable' };
export type SampleApplicationsResult = { ok: true; applications: MyApplications } | NotLoaded;
export type SampleApplicationResult = { ok: true; detail: MyApplicationDetail } | NotLoaded;

/**
 * Loads the fictional member's applications. "not_found" means demonstration
 * content is off here; "unavailable" means it could not be loaded. Never throws.
 */
export async function fetchSampleApplications(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleApplicationsResult> {
  try {
    const { data, response } = await client.GET('/v1/applications/sample', { signal });
    if (data) return { ok: true, applications: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one fictional application with its receipt and timeline. Never throws. */
export async function fetchSampleApplication(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<SampleApplicationResult> {
  try {
    const { data, response } = await client.GET('/v1/applications/sample/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, detail: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type AccountOverview = ApiSchemas['AccountOverview'];
export type SampleAccountResult = { ok: true; account: AccountOverview } | NotLoaded;

/** Loads the fictional member's account overview. Never throws. */
export async function fetchSampleAccount(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleAccountResult> {
  try {
    const { data, response } = await client.GET('/v1/account/sample', { signal });
    if (data) return { ok: true, account: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type ConnectionsOverview = ApiSchemas['ConnectionsOverview'];
export type ConnectionsResult = { ok: true; overview: ConnectionsOverview } | NotLoaded;

/** Loads the fictional member's connections. Never throws. */
export async function fetchSampleConnections(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<ConnectionsResult> {
  try {
    const { data, response } = await client.GET('/v1/connections/sample', { signal });
    return data
      ? { ok: true, overview: data }
      : { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type InvestorOverview = ApiSchemas['InvestorOverview'];
export type InvestorProject = ApiSchemas['InvestorProject'];
export type PitchRequests = ApiSchemas['PitchRequests'];
export type InvestorOverviewResult = { ok: true; overview: InvestorOverview } | NotLoaded;
export type InvestorProjectResult = { ok: true; detail: InvestorProject } | NotLoaded;
export type PitchRequestsResult = { ok: true; page: PitchRequests } | NotLoaded;

const notLoaded = (status: number): NotLoaded => ({
  ok: false,
  reason: status === 404 ? 'not_found' : 'unavailable',
});

/** Loads the fictional partner's overview. Never throws. */
export async function fetchSampleInvestorOverview(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<InvestorOverviewResult> {
  try {
    const { data, response } = await client.GET('/v1/investor/sample', { signal });
    return data ? { ok: true, overview: data } : notLoaded(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one project as the fictional partner may see it. Never throws. */
export async function fetchSampleInvestorProject(
  client: ApiClient,
  projectId: string,
  signal?: AbortSignal,
): Promise<InvestorProjectResult> {
  try {
    const { data, response } = await client.GET('/v1/investor/sample/projects/{projectId}', {
      params: { path: { projectId } },
      signal,
    });
    return data ? { ok: true, detail: data } : notLoaded(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads the fictional owner's pitch requests. Never throws. */
export async function fetchSamplePitchRequests(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<PitchRequestsResult> {
  try {
    const { data, response } = await client.GET('/v1/studio/sample/pitch-requests', { signal });
    return data ? { ok: true, page: data } : notLoaded(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type StudioSharing = ApiSchemas['StudioSharing'];
export type SampleSharingResult = { ok: true; sharing: StudioSharing } | NotLoaded;

/** Loads who can open the fictional member's work. Never throws. */
export async function fetchSampleSharing(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleSharingResult> {
  try {
    const { data, response } = await client.GET('/v1/studio/sample/sharing', { signal });
    if (data) return { ok: true, sharing: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type ProjectDetail = ApiSchemas['ProjectDetail'];
export type OrganizationDetail = ApiSchemas['OrganizationDetail'];
export type ProjectResult = { ok: true; project: ProjectDetail } | NotLoaded;
export type OrganizationResult = { ok: true; organization: OrganizationDetail } | NotLoaded;

/** Loads a public project page. Never throws. */
export async function fetchProject(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<ProjectResult> {
  try {
    const { data, response } = await client.GET('/v1/projects/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, project: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads a public organization page. Never throws. */
export async function fetchOrganization(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<OrganizationResult> {
  try {
    const { data, response } = await client.GET('/v1/organizations/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, organization: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type DiscoverPage = ApiSchemas['DiscoverResponse'];
export type DiscoverItem = DiscoverPage['items'][number];
export type PersonSummary = ApiSchemas['PersonSummary'];
export type ProjectSummary = ApiSchemas['ProjectSummary'];
export type OrganizationSummary = ApiSchemas['OrganizationSummary'];
export type PersonProfile = ApiSchemas['PersonProfile'];
export type DiscoverQuery = NonNullable<paths['/v1/discover']['get']['parameters']['query']>;
export type DiscoverPageResult = { ok: true; page: DiscoverPage } | { ok: false };
export type PersonProfileResult =
  { ok: true; profile: PersonProfile } | { ok: false; reason: 'not_found' | 'unavailable' };

/** Searches people, projects or organizations. Never throws. */
export async function fetchDiscoverPage(
  client: ApiClient,
  query: DiscoverQuery = {},
  signal?: AbortSignal,
): Promise<DiscoverPageResult> {
  try {
    const { data } = await client.GET('/v1/discover', { params: { query }, signal });
    return data ? { ok: true, page: data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** Loads a public profile. Distinguishes "does not exist" from "could not load". Never throws. */
export async function fetchPersonProfile(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<PersonProfileResult> {
  try {
    const { data, response } = await client.GET('/v1/people/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, profile: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type OpportunityList = ApiSchemas['OpportunityList'];
export type OpportunitySummary = ApiSchemas['OpportunitySummary'];
export type OpportunityDetail = ApiSchemas['OpportunityDetail'];
export type OpportunityQuery = NonNullable<
  paths['/v1/opportunities']['get']['parameters']['query']
>;
export type OpportunityListResult = { ok: true; page: OpportunityList } | { ok: false };
export type OpportunityResult =
  { ok: true; opportunity: OpportunityDetail } | { ok: false; reason: 'not_found' | 'unavailable' };

/** Browses opportunities. Never throws. */
export async function fetchOpportunities(
  client: ApiClient,
  query: OpportunityQuery = {},
  signal?: AbortSignal,
): Promise<OpportunityListResult> {
  try {
    const { data } = await client.GET('/v1/opportunities', { params: { query }, signal });
    return data ? { ok: true, page: data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** Loads one listing. Distinguishes "does not exist" from "could not load". Never throws. */
export async function fetchOpportunity(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<OpportunityResult> {
  try {
    const { data, response } = await client.GET('/v1/opportunities/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, opportunity: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type StudioDraft = ApiSchemas['StudioDraft'];
export type SampleStudioResult =
  { ok: true; studio: StudioDraft } | { ok: false; reason: 'not_found' | 'unavailable' };

/**
 * Loads the fictional sample studio. "not_found" means demonstration content is
 * off here; "unavailable" means it could not be loaded. Never throws.
 */
export async function fetchSampleStudio(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleStudioResult> {
  try {
    const { data, response } = await client.GET('/v1/studio/sample', { signal });
    if (data) return { ok: true, studio: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type InboxResponse = ApiSchemas['InboxResponse'];
export type Conversation = ApiSchemas['Conversation'];
export type NotificationsResponse = ApiSchemas['NotificationsResponse'];
type Missing = { ok: false; reason: 'not_found' | 'unavailable' };
export type SampleInboxResult = { ok: true; inbox: InboxResponse } | Missing;
export type SampleConversationResult = { ok: true; conversation: Conversation } | Missing;
export type SampleNotificationsResult = { ok: true; page: NotificationsResponse } | Missing;

const missing = (status: number): Missing => ({
  ok: false,
  reason: status === 404 ? 'not_found' : 'unavailable',
});

/**
 * Loads the fictional sample inbox. "not_found" means demonstration content is off
 * here; "unavailable" means it could not be loaded. Never throws.
 */
export async function fetchSampleInbox(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleInboxResult> {
  try {
    const { data, response } = await client.GET('/v1/messages/sample', { signal });
    return data ? { ok: true, inbox: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one fictional conversation with its messages. Never throws. */
export async function fetchSampleConversation(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<SampleConversationResult> {
  try {
    const { data, response } = await client.GET('/v1/messages/sample/{id}', {
      params: { path: { id } },
      signal,
    });
    return data ? { ok: true, conversation: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads the fictional sample notifications. Never throws. */
export async function fetchSampleNotifications(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleNotificationsResult> {
  try {
    const { data, response } = await client.GET('/v1/notifications/sample', { signal });
    return data ? { ok: true, page: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type WorkspaceMemberships = ApiSchemas['WorkspaceMemberships'];
export type Workspace = ApiSchemas['Workspace'];
export type WorkspaceSeatRole = Workspace['viewingAs'];
export type SampleMembershipsResult = { ok: true; page: WorkspaceMemberships } | Missing;
export type SampleWorkspaceResult = { ok: true; workspace: Workspace } | Missing;

/**
 * Loads the organizations a fictional person holds a seat in. "not_found" means
 * demonstration content is off here. Never throws.
 */
export async function fetchSampleMemberships(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleMembershipsResult> {
  try {
    const { data, response } = await client.GET('/v1/workspace/sample', { signal });
    return data ? { ok: true, page: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/**
 * Loads one fictional organization's workspace as the API prepares it for a seat.
 * "not_found" also covers an organization the viewer holds no seat in. Never throws.
 */
export async function fetchSampleWorkspace(
  client: ApiClient,
  organizationId: string,
  as?: WorkspaceSeatRole,
  signal?: AbortSignal,
): Promise<SampleWorkspaceResult> {
  try {
    const { data, response } = await client.GET('/v1/workspace/sample/{organizationId}', {
      params: { path: { organizationId }, query: as ? { as } : {} },
      signal,
    });
    return data ? { ok: true, workspace: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type ApplicantBoard = ApiSchemas['ApplicantBoard'];
export type ApplicantDetail = ApiSchemas['ApplicantDetail'];
export type SampleApplicantsResult = { ok: true; board: ApplicantBoard } | Missing;
export type SampleApplicantResult = { ok: true; detail: ApplicantDetail } | Missing;

/** Where one listing's applications are read from. */
export interface ApplicantsAddress {
  organizationId: string;
  listingId: string;
  /** A demonstration viewpoint; leave out for the seat really held. */
  as?: WorkspaceSeatRole;
}

/**
 * Loads everyone who applied to one fictional listing. "not_found" also covers a
 * listing of an organization the viewer holds no seat in. Never throws.
 */
export async function fetchSampleApplicants(
  client: ApiClient,
  { organizationId, listingId, as }: ApplicantsAddress,
  signal?: AbortSignal,
): Promise<SampleApplicantsResult> {
  try {
    const { data, response } = await client.GET(
      '/v1/workspace/sample/{organizationId}/listings/{listingId}/applicants',
      { params: { path: { organizationId, listingId }, query: as ? { as } : {} }, signal },
    );
    return data ? { ok: true, board: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one fictional application. Never throws. */
export async function fetchSampleApplicant(
  client: ApiClient,
  { organizationId, listingId, as }: ApplicantsAddress,
  applicantId: string,
  signal?: AbortSignal,
): Promise<SampleApplicantResult> {
  try {
    const { data, response } = await client.GET(
      '/v1/workspace/sample/{organizationId}/listings/{listingId}/applicants/{applicantId}',
      {
        params: { path: { organizationId, listingId, applicantId }, query: as ? { as } : {} },
        signal,
      },
    );
    return data ? { ok: true, detail: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type Shortlists = ApiSchemas['Shortlists'];
export type Shortlist = ApiSchemas['Shortlist'];
export type SampleShortlistsResult = { ok: true; page: Shortlists } | Missing;
export type SampleShortlistResult = { ok: true; detail: Shortlist } | Missing;

/** Loads one fictional organization's shortlists. Never throws. */
export async function fetchSampleShortlists(
  client: ApiClient,
  organizationId: string,
  as?: WorkspaceSeatRole,
  signal?: AbortSignal,
): Promise<SampleShortlistsResult> {
  try {
    const { data, response } = await client.GET(
      '/v1/workspace/sample/{organizationId}/shortlists',
      { params: { path: { organizationId }, query: as ? { as } : {} }, signal },
    );
    return data ? { ok: true, page: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one fictional shortlist and the people on it. Never throws. */
export async function fetchSampleShortlist(
  client: ApiClient,
  organizationId: string,
  shortlistId: string,
  as?: WorkspaceSeatRole,
  signal?: AbortSignal,
): Promise<SampleShortlistResult> {
  try {
    const { data, response } = await client.GET(
      '/v1/workspace/sample/{organizationId}/shortlists/{shortlistId}',
      { params: { path: { organizationId, shortlistId }, query: as ? { as } : {} }, signal },
    );
    return data ? { ok: true, detail: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type OrganizationInbox = ApiSchemas['OrganizationInbox'];
export type OrganizationThread = ApiSchemas['OrganizationThread'];
export type WorkspaceReport = ApiSchemas['WorkspaceReport'];
export type SampleOrganizationInboxResult = { ok: true; inbox: OrganizationInbox } | Missing;
export type SampleOrganizationThreadResult = { ok: true; detail: OrganizationThread } | Missing;
export type SampleWorkspaceReportResult = { ok: true; report: WorkspaceReport } | Missing;

/** Loads one fictional organization's conversations. Never throws. */
export async function fetchSampleOrganizationInbox(
  client: ApiClient,
  organizationId: string,
  as?: WorkspaceSeatRole,
  signal?: AbortSignal,
): Promise<SampleOrganizationInboxResult> {
  try {
    const { data, response } = await client.GET('/v1/workspace/sample/{organizationId}/inbox', {
      params: { path: { organizationId }, query: as ? { as } : {} },
      signal,
    });
    return data ? { ok: true, inbox: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one fictional conversation between an organization and a person. Never throws. */
export async function fetchSampleOrganizationThread(
  client: ApiClient,
  organizationId: string,
  threadId: string,
  as?: WorkspaceSeatRole,
  signal?: AbortSignal,
): Promise<SampleOrganizationThreadResult> {
  try {
    const { data, response } = await client.GET(
      '/v1/workspace/sample/{organizationId}/inbox/{threadId}',
      { params: { path: { organizationId, threadId }, query: as ? { as } : {} }, signal },
    );
    return data ? { ok: true, detail: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Loads one fictional organization's report. Never throws. */
export async function fetchSampleWorkspaceReport(
  client: ApiClient,
  organizationId: string,
  as?: WorkspaceSeatRole,
  signal?: AbortSignal,
): Promise<SampleWorkspaceReportResult> {
  try {
    const { data, response } = await client.GET('/v1/workspace/sample/{organizationId}/reports', {
      params: { path: { organizationId }, query: as ? { as } : {} },
      signal,
    });
    return data ? { ok: true, report: data } : missing(response.status);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export * from './admin';
