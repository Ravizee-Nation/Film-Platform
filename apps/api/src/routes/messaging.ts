import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  buildError,
  conversationSchema,
  inboxResponseSchema,
  notificationsResponseSchema,
} from '@film/domain';
import { z } from 'zod';
import { DEMO_VIEWER, demoConversations, demoInbox, demoNotifications } from '../demo/messaging';
import { withErrorResponses } from '../schemas';

export interface MessagingRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * Messages and notifications. Until members have accounts there is no inbox of
 * anyone's own to read, and nothing can be sent: these endpoints serve one fictional
 * member's inbox so the screens can be reviewed. They are public because they hold
 * no real data, and they disappear when demonstration content is off.
 *
 * Real conversations must never be served from a public route. They move behind
 * 'authenticated' access, with a participant check on every read
 * (see docs/status/implementation-matrix.md).
 */
export const messagingRoutes: FastifyPluginAsyncZod<MessagingRouteOptions> = async (
  app,
  options,
) => {
  const now = options.now ?? (() => new Date());
  const off = options.demoContent !== 'on';

  app.get(
    '/v1/messages/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleInbox',
        tags: ['messages'],
        summary:
          'A fictional member’s conversations and message requests. Demonstration content only.',
        response: withErrorResponses({ 200: inboxResponseSchema }),
      },
    },
    async (request, reply) => {
      if (off) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There is no sample inbox here.', request.id));
      }
      return { viewer: DEMO_VIEWER, conversations: demoInbox(now()) };
    },
  );

  app.get(
    '/v1/messages/sample/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleConversation',
        tags: ['messages'],
        summary: 'One fictional conversation with its messages. Demonstration content only.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: conversationSchema }),
      },
    },
    async (request, reply) => {
      const conversation = off
        ? undefined
        : demoConversations(now()).find((candidate) => candidate.id === request.params.id);
      if (!conversation) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That conversation does not exist.', request.id));
      }
      return conversation;
    },
  );

  app.get(
    '/v1/notifications/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleNotifications',
        tags: ['notifications'],
        summary: 'A fictional member’s notifications. Demonstration content only.',
        response: withErrorResponses({ 200: notificationsResponseSchema }),
      },
    },
    async (request, reply) => {
      if (off) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There are no sample notifications here.', request.id));
      }
      return { viewer: DEMO_VIEWER, notifications: demoNotifications(now()) };
    },
  );
};
