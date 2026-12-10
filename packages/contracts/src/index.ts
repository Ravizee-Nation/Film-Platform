import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './schema';

export type { components, paths } from './schema';
export type ApiSchemas = components['schemas'];
export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * Typed client for the Film Platform API. Generated types come from the
 * committed OpenAPI spec, so a server change that breaks clients fails CI.
 */
export function createApiClient(baseUrl: string, options: Omit<ClientOptions, 'baseUrl'> = {}) {
  return createClient<paths>({ ...options, baseUrl });
}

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
