import {
  fetchSampleApplicant,
  fetchSampleApplicants,
  fetchSampleMemberships,
  fetchSampleOrganizationInbox,
  fetchSampleOrganizationThread,
  fetchSampleShortlist,
  fetchSampleShortlists,
  fetchSampleWorkspace,
  fetchSampleWorkspaceReport,
  type WorkspaceSeatRole,
} from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

const timeout = () => AbortSignal.timeout(3000);

export const loadMemberships = cache(() => fetchSampleMemberships(serverApiClient(), timeout()));
/** One workspace per request and viewpoint, shared by the page and its metadata. */
export const loadWorkspace = cache((organizationId: string, as?: WorkspaceSeatRole) =>
  fetchSampleWorkspace(serverApiClient(), organizationId, as, timeout()),
);

export const loadApplicants = cache(
  (organizationId: string, listingId: string, as?: WorkspaceSeatRole) =>
    fetchSampleApplicants(serverApiClient(), { organizationId, listingId, as }, timeout()),
);
export const loadApplicant = cache(
  (organizationId: string, listingId: string, applicantId: string, as?: WorkspaceSeatRole) =>
    fetchSampleApplicant(
      serverApiClient(),
      { organizationId, listingId, as },
      applicantId,
      timeout(),
    ),
);

export const loadShortlists = cache((organizationId: string, as?: WorkspaceSeatRole) =>
  fetchSampleShortlists(serverApiClient(), organizationId, as, timeout()),
);
export const loadShortlist = cache(
  (organizationId: string, shortlistId: string, as?: WorkspaceSeatRole) =>
    fetchSampleShortlist(serverApiClient(), organizationId, shortlistId, as, timeout()),
);

export const loadOrganizationInbox = cache((organizationId: string, as?: WorkspaceSeatRole) =>
  fetchSampleOrganizationInbox(serverApiClient(), organizationId, as, timeout()),
);
export const loadOrganizationThread = cache(
  (organizationId: string, threadId: string, as?: WorkspaceSeatRole) =>
    fetchSampleOrganizationThread(serverApiClient(), organizationId, threadId, as, timeout()),
);
export const loadWorkspaceReport = cache((organizationId: string, as?: WorkspaceSeatRole) =>
  fetchSampleWorkspaceReport(serverApiClient(), organizationId, as, timeout()),
);
