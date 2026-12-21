import {
  fetchSampleMemberships,
  fetchSampleWorkspace,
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
