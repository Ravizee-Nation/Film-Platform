import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { buildError, connectionsOverviewSchema } from '@film/domain';
import { demoConnections } from '../demo/connections';
import { withErrorResponses } from '../schemas';

export interface ConnectionsRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * Connections and followers. Until members have accounts there are no connections:
 * the only endpoint serves a fictional member's so the screens can be reviewed. It
 * reads nothing about the caller and nothing can be requested, accepted or removed.
 */
export const connectionsRoutes: FastifyPluginAsyncZod<ConnectionsRouteOptions> = async (
  app,
  options,
) => {
  const now = options.now ?? (() => new Date());
  app.get(
    '/v1/connections/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleConnections',
        tags: ['connections'],
        summary:
          'A fictional member’s connections, requests and follows. Followers are a count only. Demonstration content only; not the caller’s.',
        response: withErrorResponses({ 200: connectionsOverviewSchema }),
      },
    },
    async (request, reply) => {
      if (options.demoContent !== 'on') {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There are no sample connections here.', request.id));
      }
      return demoConnections(now());
    },
  );
};
