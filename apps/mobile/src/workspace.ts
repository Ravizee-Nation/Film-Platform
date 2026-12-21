import {
  createApiClient,
  fetchSampleApplicant,
  fetchSampleApplicants,
  fetchSampleMemberships,
  fetchSampleWorkspace,
  type ApplicantsAddress,
  type SampleApplicantResult,
  type SampleApplicantsResult,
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

export type ApplicantsLoader = (address: ApplicantsAddress) => Promise<SampleApplicantsResult>;
export type ApplicantLoader = (
  address: ApplicantsAddress,
  applicantId: string,
) => Promise<SampleApplicantResult>;
export const loadApplicants: ApplicantsLoader = (address) =>
  fetchSampleApplicants(client(), address);
export const loadApplicant: ApplicantLoader = (address, applicantId) =>
  fetchSampleApplicant(client(), address, applicantId);

export const DEMO_WORKSPACE_NOTICE = (viewerName: string) =>
  `Demonstration workspace. ${viewerName} and these organizations are fictional. Partner accounts are not open: nothing can be created, published, invited or changed here.`;
