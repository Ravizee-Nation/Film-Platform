import type { ApiClient, ApiSchemas } from './client';
import type { paths } from './schema';

export * from './client';

export type FeedPage = ApiSchemas['FeedResponse'];
export type FeedItem = ApiSchemas['FeedItem'];
export type FeedQuery = NonNullable<paths['/v1/feed']['get']['parameters']['query']>;
export type FeedPageResult = { ok: true; page: FeedPage } | { ok: false };

/** Fetches one page of the Home feed. Never throws: failures return `{ ok: false }`. */
export async function fetchFeedPage(
  client: ApiClient,
  query: FeedQuery = {},
  signal?: AbortSignal,
): Promise<FeedPageResult> {
  try {
    const { data } = await client.GET('/v1/feed', { params: { query }, signal });
    return data ? { ok: true, page: data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export type DiscoverPage = ApiSchemas['DiscoverResponse'];
export type DiscoverItem = DiscoverPage['items'][number];
export type PersonSummary = ApiSchemas['PersonSummary'];
export type ProjectSummary = ApiSchemas['ProjectSummary'];
export type OrganizationSummary = ApiSchemas['OrganizationSummary'];
export type PersonProfile = ApiSchemas['PersonProfile'];
export type DiscoverQuery = NonNullable<paths['/v1/discover']['get']['parameters']['query']>;
export type DiscoverPageResult = { ok: true; page: DiscoverPage } | { ok: false };
export type PersonProfileResult =
  { ok: true; profile: PersonProfile } | { ok: false; reason: 'not_found' | 'unavailable' };

/** Searches people, projects or organizations. Never throws. */
export async function fetchDiscoverPage(
  client: ApiClient,
  query: DiscoverQuery = {},
  signal?: AbortSignal,
): Promise<DiscoverPageResult> {
  try {
    const { data } = await client.GET('/v1/discover', { params: { query }, signal });
    return data ? { ok: true, page: data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** Loads a public profile. Distinguishes "does not exist" from "could not load". Never throws. */
export async function fetchPersonProfile(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<PersonProfileResult> {
  try {
    const { data, response } = await client.GET('/v1/people/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, profile: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type OpportunityList = ApiSchemas['OpportunityList'];
export type OpportunitySummary = ApiSchemas['OpportunitySummary'];
export type OpportunityDetail = ApiSchemas['OpportunityDetail'];
export type OpportunityQuery = NonNullable<
  paths['/v1/opportunities']['get']['parameters']['query']
>;
export type OpportunityListResult = { ok: true; page: OpportunityList } | { ok: false };
export type OpportunityResult =
  { ok: true; opportunity: OpportunityDetail } | { ok: false; reason: 'not_found' | 'unavailable' };

/** Browses opportunities. Never throws. */
export async function fetchOpportunities(
  client: ApiClient,
  query: OpportunityQuery = {},
  signal?: AbortSignal,
): Promise<OpportunityListResult> {
  try {
    const { data } = await client.GET('/v1/opportunities', { params: { query }, signal });
    return data ? { ok: true, page: data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** Loads one listing. Distinguishes "does not exist" from "could not load". Never throws. */
export async function fetchOpportunity(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<OpportunityResult> {
  try {
    const { data, response } = await client.GET('/v1/opportunities/{id}', {
      params: { path: { id } },
      signal,
    });
    if (data) return { ok: true, opportunity: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export type StudioDraft = ApiSchemas['StudioDraft'];
export type SampleStudioResult =
  { ok: true; studio: StudioDraft } | { ok: false; reason: 'not_found' | 'unavailable' };

/**
 * Loads the fictional sample studio. "not_found" means demonstration content is
 * off here; "unavailable" means it could not be loaded. Never throws.
 */
export async function fetchSampleStudio(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<SampleStudioResult> {
  try {
    const { data, response } = await client.GET('/v1/studio/sample', { signal });
    if (data) return { ok: true, studio: data };
    return { ok: false, reason: response.status === 404 ? 'not_found' : 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export * from './admin';
