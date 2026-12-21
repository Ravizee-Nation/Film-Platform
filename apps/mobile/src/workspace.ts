import {
  createApiClient,
  fetchSampleMemberships,
  fetchSampleWorkspace,
  type SampleMembershipsResult,
  type SampleWorkspaceResult,
  type WorkspaceSeatRole,
} from '@film/contracts';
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

export const DEMO_WORKSPACE_NOTICE = (viewerName: string) =>
  `Demonstration workspace. ${viewerName} and these organizations are fictional. Partner accounts are not open: nothing can be created, published, invited or changed here.`;
