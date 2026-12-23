import {
  fetchSampleInvestorOverview,
  fetchSampleInvestorProject,
  fetchSamplePitchRequests,
} from '@film/contracts';
import { cache } from 'react';
import { serverApiClient } from './api';

const signal = () => AbortSignal.timeout(3000);

/** The fictional partner's overview. One request per page. */
export const loadInvestorOverview = cache(() =>
  fetchSampleInvestorOverview(serverApiClient(), signal()),
);
export const loadInvestorProject = cache((id: string) =>
  fetchSampleInvestorProject(serverApiClient(), id, signal()),
);
export const loadPitchRequests = cache(() => fetchSamplePitchRequests(serverApiClient(), signal()));
