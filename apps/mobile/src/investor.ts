import {
  createApiClient,
  fetchSampleInvestorOverview,
  fetchSampleInvestorProject,
  type InvestorOverviewResult,
  type InvestorProjectResult,
} from '@film/contracts';
import { apiBaseUrl } from './api';

export type InvestorOverviewLoader = () => Promise<InvestorOverviewResult>;
export type InvestorProjectLoader = (id: string) => Promise<InvestorProjectResult>;

export const loadInvestorOverview: InvestorOverviewLoader = () =>
  fetchSampleInvestorOverview(createApiClient(apiBaseUrl()));
export const loadInvestorProject: InvestorProjectLoader = (id) =>
  fetchSampleInvestorProject(createApiClient(apiBaseUrl()), id);
