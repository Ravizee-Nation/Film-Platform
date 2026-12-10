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
