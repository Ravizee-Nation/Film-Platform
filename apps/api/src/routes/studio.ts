import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { buildError, studioDraftSchema, studioSharingSchema } from '@film/domain';
import { demoSharing } from '../demo/sharing';
import { DEMO_STUDIO } from '../demo/studio';
import { withErrorResponses } from '../schemas';

export interface StudioRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * Creator Studio. Until members have accounts there is no "my studio" to load or
 * save: the only endpoint serves a fictional member's studio, so the screens can be
 * reviewed with realistic content. It is public because it holds no real data, and
 * it disappears when demonstration content is off.
 */
export const studioRoutes: FastifyPluginAsyncZod<StudioRouteOptions> = async (app, options) => {
  app.get(
    '/v1/studio/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleStudio',
        tags: ['studio'],
        summary:
          'A fictional member’s Creator Studio, including items that are not public. Demonstration content only.',
        response: withErrorResponses({ 200: studioDraftSchema }),
      },
    },
    async (request, reply) => {
      if (options.demoContent !== 'on') {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There is no sample studio here.', request.id));
      }
      return DEMO_STUDIO;
    },
  );

  const now = options.now ?? (() => new Date());
  app.get(
    '/v1/studio/sample/sharing',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleSharing',
        tags: ['studio'],
        summary:
          'Who can open a fictional member’s work, and who has asked to. Names of items only, never the work. Demonstration content only.',
        response: withErrorResponses({ 200: studioSharingSchema }),
      },
    },
    async (request, reply) => {
      if (options.demoContent !== 'on') {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There is no sample studio here.', request.id));
      }
      return demoSharing(now());
    },
  );
};
