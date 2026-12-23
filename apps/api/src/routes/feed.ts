import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  FEED_COMMENTS_SHOWN,
  buildError,
  feedItemDetailSchema,
  feedFilters,
  feedQuerySchema,
  feedResponseSchema,
  type FeedItem,
} from '@film/domain';
import { z } from 'zod';
import { demoComments, demoFeed } from '../demo/feed';
import { withErrorResponses } from '../schemas';

export interface FeedRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

const encodeCursor = (offset: number) => Buffer.from(`o:${offset}`).toString('base64url');
function decodeCursor(cursor: string | undefined): number | null {
  if (cursor === undefined) return 0;
  const match = /^o:(\d{1,6})$/.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
  return match ? Number(match[1]) : null;
}

/**
 * GET /v1/feed. Public while it serves only synthetic content: no personal data and
 * no accounts exist yet. When the feed becomes database-backed it moves behind
 * 'authenticated' access with per-viewer visibility (see docs/status/implementation-matrix.md).
 */
export const feedRoutes: FastifyPluginAsyncZod<FeedRouteOptions> = async (app, options) => {
  const now = options.now ?? (() => new Date());

  app.get(
    '/v1/feed',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getFeed',
        tags: ['feed'],
        summary:
          'Home feed: pinned agency news first, then newest first. Synthetic while DEMO_CONTENT is on.',
        querystring: feedQuerySchema,
        response: withErrorResponses({ 200: feedResponseSchema }),
      },
    },
    async (request, reply) => {
      const { filter, cursor, limit } = request.query;
      const offset = decodeCursor(cursor);
      if (offset === null) {
        return reply
          .code(400)
          .send(buildError('VALIDATION_FAILED', 'The cursor is not valid.', request.id));
      }
      if (options.demoContent === 'off') return { items: [], demo: false };

      const kinds = new Set<string>(feedFilters.find((f) => f.key === filter)!.kinds);
      const all = demoFeed(now()).filter((item: FeedItem) => kinds.has(item.kind));
      const ordered = [...all.filter((i) => i.pinned), ...all.filter((i) => !i.pinned)];
      const page = ordered.slice(offset, offset + limit);
      const next = offset + limit < ordered.length ? encodeCursor(offset + limit) : undefined;
      return { items: page, demo: true, ...(next ? { nextCursor: next } : {}) };
    },
  );

  app.get(
    '/v1/feed/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getFeedItem',
        tags: ['feed'],
        summary:
          'One feed item with its latest comments, oldest first. Synthetic while DEMO_CONTENT is on.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: feedItemDetailSchema }),
      },
    },
    async (request, reply) => {
      const item =
        options.demoContent === 'on'
          ? demoFeed(now()).find((candidate) => candidate.id === request.params.id)
          : undefined;
      if (!item) {
        return reply
          .code(404)
          .send(
            buildError('NOT_FOUND', 'This post does not exist or has been removed.', request.id),
          );
      }
      return { item, comments: demoComments(item, FEED_COMMENTS_SHOWN), demo: true };
    },
  );
};
