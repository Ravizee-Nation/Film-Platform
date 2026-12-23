import {
  createApiClient,
  fetchSampleApplication,
  fetchSampleApplications,
  type SampleApplicationResult,
  type SampleApplicationsResult,
} from '@film/contracts';
import { apiBaseUrl } from './api';

export type ApplicationsLoader = () => Promise<SampleApplicationsResult>;
export type ApplicationLoader = (id: string) => Promise<SampleApplicationResult>;

const client = () => createApiClient(apiBaseUrl());
export const loadApplications: ApplicationsLoader = () => fetchSampleApplications(client());
export const loadApplication: ApplicationLoader = (id) => fetchSampleApplication(client(), id);

export const applicationsDemoNotice = (viewerName: string) =>
  `Demonstration applications. ${viewerName} and these applications are fictional. Applying is not switched on: nothing has been sent, and nothing can be withdrawn here.`;
