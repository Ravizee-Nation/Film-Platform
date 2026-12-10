import { z } from 'zod';

/**
 * Home feed contract. Shared by the API, web and mobile so the item kinds, filters
 * and pagination rules exist once. While accounts are not live the API serves only
 * synthetic content (see DEMO_CONTENT); the contract does not change when the feed
 * becomes database-backed.
 */

export const feedItemKinds = [
  'news',
  'casting',
  'job',
  'studio_update',
  'post',
  'partner_announcement',
  'resource',
  'event',
  'project_update',
  'collaboration',
] as const;
export const feedItemKindSchema = z.enum(feedItemKinds);
export type FeedItemKind = z.infer<typeof feedItemKindSchema>;

/** Filter chips shown above the feed, in order. Each maps to one or more kinds. */
export const feedFilters = [
  { key: 'all', label: 'All', kinds: [...feedItemKinds] },
  { key: 'news', label: 'News', kinds: ['news', 'studio_update', 'partner_announcement'] },
  { key: 'casting', label: 'Casting', kinds: ['casting'] },
  { key: 'jobs', label: 'Jobs', kinds: ['job'] },
  { key: 'events', label: 'Events', kinds: ['event'] },
  { key: 'projects', label: 'Projects', kinds: ['project_update', 'collaboration'] },
  { key: 'resources', label: 'Resources', kinds: ['resource'] },
  { key: 'people', label: 'People', kinds: ['post'] },
] as const satisfies readonly { key: string; label: string; kinds: readonly FeedItemKind[] }[];
export const feedFilterKeySchema = z.enum(
  feedFilters.map((filter) => filter.key) as [string, ...string[]],
);
export type FeedFilterKey = (typeof feedFilters)[number]['key'];

/** Human label for each kind, used as the card's eyebrow. */
export const feedKindLabels: Record<FeedItemKind, string> = {
  news: 'Industry news',
  casting: 'Casting call',
  job: 'Production job',
  studio_update: 'Studio update',
  post: 'Post',
  partner_announcement: 'Partner announcement',
  resource: 'Resource',
  event: 'Event',
  project_update: 'Project update',
  collaboration: 'Collaboration request',
};

export const feedAuthorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  headline: z.string(),
  type: z.enum(['member', 'organization', 'agency']),
  verified: z.boolean(),
});
export type FeedAuthor = z.infer<typeof feedAuthorSchema>;

export const feedMediaSchema = z.object({
  kind: z.enum(['image', 'video', 'audio', 'document']),
  /** Required: every media item is described for screen readers. */
  alt: z.string().min(1),
  /** Video and audio length in seconds; document page count for documents. */
  length: z.number().int().positive().optional(),
});
export type FeedMedia = z.infer<typeof feedMediaSchema>;

export const feedLinkSchema = z.object({
  type: z.enum(['opportunity', 'event', 'project', 'resource', 'organization']),
  id: z.string().min(1),
  label: z.string().min(1),
});

export const feedItemSchema = z
  .object({
    id: z.string().min(1),
    kind: feedItemKindSchema,
    author: feedAuthorSchema,
    publishedAt: z.iso.datetime(),
    title: z.string().optional(),
    body: z.string(),
    media: feedMediaSchema.optional(),
    link: feedLinkSchema.optional(),
    /** Short facts shown as chips: location, deadline, pay type. */
    facts: z.array(z.string()).max(4),
    stats: z.object({
      applause: z.number().int().nonnegative(),
      comments: z.number().int().nonnegative(),
    }),
    /** True for agency news pinned to the top of the feed. */
    pinned: z.boolean(),
    /** True for every item while the feed serves demonstration content. */
    synthetic: z.boolean(),
  })
  .meta({ id: 'FeedItem' });
export type FeedItem = z.infer<typeof feedItemSchema>;

export const FEED_PAGE_SIZE_MAX = 50;

export const feedQuerySchema = z.object({
  filter: feedFilterKeySchema.default('all'),
  cursor: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(FEED_PAGE_SIZE_MAX).default(10),
});
export type FeedQuery = z.infer<typeof feedQuerySchema>;

export const feedResponseSchema = z
  .object({
    items: z.array(feedItemSchema),
    /** Opaque; pass back as `cursor` for the next page. Absent on the last page. */
    nextCursor: z.string().optional(),
    /** True while the feed serves synthetic demonstration content. */
    demo: z.boolean(),
  })
  .meta({ id: 'FeedResponse' });
export type FeedResponse = z.infer<typeof feedResponseSchema>;

/** Which filter keys include an item of this kind. */
export function filtersForKind(kind: FeedItemKind): FeedFilterKey[] {
  return feedFilters
    .filter((filter) => (filter.kinds as readonly string[]).includes(kind))
    .map((filter) => filter.key);
}
