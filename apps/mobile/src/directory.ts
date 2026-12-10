import {
  createApiClient,
  fetchDiscoverPage,
  fetchPersonProfile,
  type DiscoverPageResult,
  type DiscoverQuery,
  type PersonProfileResult,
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
