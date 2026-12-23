import { fetchOrganization, fetchProject } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

const timeout = () => AbortSignal.timeout(3000);

/** One page per request, shared by the page and its metadata. */
export const loadProject = cache((id: string) => fetchProject(serverApiClient(), id, timeout()));
export const loadOrganization = cache((id: string) =>
  fetchOrganization(serverApiClient(), id, timeout()),
);
