import { z } from 'zod';
import { feedAuthorSchema, feedItemSchema, type FeedItemKind } from './feed';

/** One feed item opened on its own page, with the latest comments on it. */
export const feedCommentSchema = z.object({
  id: z.string(),
  author: feedAuthorSchema,
  body: z.string(),
  postedAt: z.iso.datetime(),
  synthetic: z.boolean(),
});
export type FeedComment = z.infer<typeof feedCommentSchema>;

export const FEED_COMMENTS_SHOWN = 4;

export const feedItemDetailSchema = z
  .object({
    item: feedItemSchema,
    /** Oldest first. Only the latest few; `item.stats.comments` is the full count. */
    comments: z.array(feedCommentSchema).max(FEED_COMMENTS_SHOWN),
    demo: z.boolean(),
  })
  .meta({ id: 'FeedItemDetail' });
export type FeedItemDetail = z.infer<typeof feedItemDetailSchema>;

/** News, updates and resources read as articles; the rest read as posts. */
const ARTICLE_KINDS: readonly FeedItemKind[] = [
  'news',
  'studio_update',
  'partner_announcement',
  'resource',
];
export const isArticle = (kind: FeedItemKind): boolean => ARTICLE_KINDS.includes(kind);

export function commentsLine(shown: number, total: number): string {
  if (total === 0) return 'No comments yet';
  if (shown >= total) return total === 1 ? '1 comment' : `${total} comments`;
  return `Latest ${shown} of ${total} comments`;
}

/** What a member can post themselves. News and listings come from the agency and partners. */
export const postKinds = [
  { key: 'post', label: 'An update', hint: 'Something you want your network to know.' },
  {
    key: 'project_update',
    label: 'A project update',
    hint: 'Progress on a project you are making.',
  },
  {
    key: 'collaboration',
    label: 'A collaboration request',
    hint: 'You are looking for someone to work with.',
  },
] as const satisfies readonly { key: FeedItemKind; label: string; hint: string }[];
export type PostKind = (typeof postKinds)[number]['key'];

export const POST_LIMITS = { bodyMin: 10, bodyMax: 1500, altMax: 200 };

export const postDraftSchema = z.object({
  kind: z.enum(['post', 'project_update', 'collaboration']),
  body: z.string().max(POST_LIMITS.bodyMax),
  /** A description of the picture or clip they intend to attach. Nothing is uploaded. */
  mediaAlt: z.string().max(POST_LIMITS.altMax),
});
export type PostDraft = z.infer<typeof postDraftSchema>;

export const emptyPostDraft = (): PostDraft => ({ kind: 'post', body: '', mediaAlt: '' });

export function parsePostDraft(value: unknown): PostDraft {
  const parsed = postDraftSchema.safeParse(value);
  return parsed.success ? parsed.data : emptyPostDraft();
}

const CONTACT = /(\b[\w.+-]+@[\w-]+\.[\w.]+\b)|(\+?\d[\d\s().-]{8,}\d)/;

/** Problems that would stop the post, by field. An empty object means it is ready. */
export function checkPostDraft(draft: PostDraft): Partial<Record<'body', string>> {
  const body = draft.body.trim();
  if (body.length < POST_LIMITS.bodyMin) {
    return { body: `Write at least ${POST_LIMITS.bodyMin} characters.` };
  }
  if (CONTACT.test(body)) {
    return {
      body: 'Take out the email address or phone number. Posts are public; people can reach you through Messages.',
    };
  }
  return {};
}
