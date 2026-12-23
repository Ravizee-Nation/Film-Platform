import { fetchSampleApplication, fetchSampleApplications } from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

const timeout = () => AbortSignal.timeout(3000);

export const loadApplications = cache(() => fetchSampleApplications(serverApiClient(), timeout()));
/** One application per request, shared by the page and its metadata. */
export const loadApplication = cache((id: string) =>
  fetchSampleApplication(serverApiClient(), id, timeout()),
);
