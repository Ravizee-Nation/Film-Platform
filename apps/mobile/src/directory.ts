import {
  createApiClient,
  fetchDiscoverPage,
  fetchOrganization,
  fetchPersonProfile,
  fetchProject,
  type DiscoverPageResult,
  type DiscoverQuery,
  type OrganizationResult,
  type PersonProfileResult,
  type ProjectResult,
} from '@film/contracts';
import type { DiscoverQuery as DomainDiscoverQuery } from '@film/domain';
import { apiBaseUrl } from './api';

/** The filters a person can set (paging is handled separately). */
export type DiscoverFilters = Pick<
  DomainDiscoverQuery,
  'type' | 'q' | 'group' | 'location' | 'available'
>;
export type DiscoverLoader = (
  filters: DiscoverFilters,
  cursor?: string,
) => Promise<DiscoverPageResult>;
export type ProfileLoader = (id: string) => Promise<PersonProfileResult>;

export const DISCOVER_PAGE_SIZE = 10;

export const loadDiscoverPage: DiscoverLoader = (filters, cursor) =>
  fetchDiscoverPage(createApiClient(apiBaseUrl()), {
    ...filters,
    cursor,
    limit: DISCOVER_PAGE_SIZE,
  } as DiscoverQuery);

export const loadPersonProfile: ProfileLoader = (id) =>
  fetchPersonProfile(createApiClient(apiBaseUrl()), id);

export type ProjectLoader = (id: string) => Promise<ProjectResult>;
export type OrganizationLoader = (id: string) => Promise<OrganizationResult>;
export const loadProject: ProjectLoader = (id) => fetchProject(createApiClient(apiBaseUrl()), id);
export const loadOrganization: OrganizationLoader = (id) =>
  fetchOrganization(createApiClient(apiBaseUrl()), id);
