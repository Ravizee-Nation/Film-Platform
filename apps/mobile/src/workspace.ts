import {
  createApiClient,
  fetchDiscoverPage,
  type DiscoverPageResult,
  type DiscoverQuery,
  fetchSampleApplicant,
  fetchSampleApplicants,
  fetchSampleMemberships,
  fetchSampleOrganizationInbox,
  fetchSampleOrganizationThread,
  fetchSampleShortlist,
  fetchSampleShortlists,
  fetchSampleWorkspace,
  type ApplicantsAddress,
  type SampleApplicantResult,
  type SampleApplicantsResult,
  type SampleMembershipsResult,
  type SampleOrganizationInboxResult,
  type SampleOrganizationThreadResult,
  type SampleShortlistResult,
  type SampleShortlistsResult,
  type SampleWorkspaceResult,
  type WorkspaceSeatRole,
} from '@film/contracts';
import type { DisciplineGroupKey } from '@film/domain';
import { apiBaseUrl } from './api';

export type MembershipsLoader = () => Promise<SampleMembershipsResult>;
export type WorkspaceLoader = (
  organizationId: string,
  as?: WorkspaceSeatRole,
) => Promise<SampleWorkspaceResult>;

const client = () => createApiClient(apiBaseUrl());
export const loadMemberships: MembershipsLoader = () => fetchSampleMemberships(client());
export const loadWorkspace: WorkspaceLoader = (organizationId, as) =>
  fetchSampleWorkspace(client(), organizationId, as);

export type ApplicantsLoader = (address: ApplicantsAddress) => Promise<SampleApplicantsResult>;
export type ApplicantLoader = (
  address: ApplicantsAddress,
  applicantId: string,
) => Promise<SampleApplicantResult>;
export const loadApplicants: ApplicantsLoader = (address) =>
  fetchSampleApplicants(client(), address);
export const loadApplicant: ApplicantLoader = (address, applicantId) =>
  fetchSampleApplicant(client(), address, applicantId);

export type ShortlistsLoader = (
  organizationId: string,
  as?: WorkspaceSeatRole,
) => Promise<SampleShortlistsResult>;
export type ShortlistLoader = (
  organizationId: string,
  shortlistId: string,
  as?: WorkspaceSeatRole,
) => Promise<SampleShortlistResult>;
export const loadShortlists: ShortlistsLoader = (organizationId, as) =>
  fetchSampleShortlists(client(), organizationId, as);
export const loadShortlist: ShortlistLoader = (organizationId, shortlistId, as) =>
  fetchSampleShortlist(client(), organizationId, shortlistId, as);

export type TalentLoader = (
  filters: { q?: string; group?: DisciplineGroupKey; available?: 'true' },
  cursor?: string,
) => Promise<DiscoverPageResult>;
/** Talent search reads the same public profiles as Discover: people only. */
export const loadTalent: TalentLoader = (filters, cursor) =>
  fetchDiscoverPage(client(), { ...filters, type: 'people', cursor, limit: 10 } as DiscoverQuery);

export const SHORTLIST_PRIVACY_NOTE =
  'Shortlists are private to this organization. People are not told they are on one. Adding, removing and notes open with partner accounts; nothing can be changed here.';

export type OrganizationInboxLoader = (
  organizationId: string,
  as?: WorkspaceSeatRole,
) => Promise<SampleOrganizationInboxResult>;
export type OrganizationThreadLoader = (
  organizationId: string,
  threadId: string,
  as?: WorkspaceSeatRole,
) => Promise<SampleOrganizationThreadResult>;
export const loadOrganizationInbox: OrganizationInboxLoader = (organizationId, as) =>
  fetchSampleOrganizationInbox(client(), organizationId, as);
export const loadOrganizationThread: OrganizationThreadLoader = (organizationId, threadId, as) =>
  fetchSampleOrganizationThread(client(), organizationId, threadId, as);

export const ORGANIZATION_INBOX_NOTE =
  'Conversations belong to the organization, not to one seat holder, and go through the platform: no contact details are shared. Replying opens with partner accounts; nothing can be sent here.';

export const DEMO_WORKSPACE_NOTICE = (viewerName: string) =>
  `Demonstration workspace. ${viewerName} and these organizations are fictional. Partner accounts are not open: nothing can be created, published, invited or changed here.`;
