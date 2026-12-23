import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { buildError, myApplicationDetailSchema, myApplicationsSchema } from '@film/domain';
import { z } from 'zod';
import { DEMO_VIEWER } from '../demo/messaging';
import { demoMyApplications } from '../demo/my-applications';
import { withErrorResponses } from '../schemas';

export interface MyApplicationsRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * A member's own applications. Until members have accounts nobody has applications
 * of their own and nothing can be sent: these endpoints serve one fictional member's
 * applications so the screens can be reviewed. They are public because they hold no
 * real data, and they disappear when demonstration content is off.
 *
 * Real applications must never be served from a public route. They move behind
 * 'authenticated' access and are read only by the member who sent them
 * (see docs/status/implementation-matrix.md).
 */
export const myApplicationsRoutes: FastifyPluginAsyncZod<MyApplicationsRouteOptions> = async (
  app,
  options,
) => {
  const now = options.now ?? (() => new Date());
  const off = options.demoContent !== 'on';

  app.get(
    '/v1/applications/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleApplications',
        tags: ['applications'],
        summary:
          'A fictional member’s applications, most recently updated first. Demonstration content only.',
        response: withErrorResponses({ 200: myApplicationsSchema }),
      },
    },
    async (request, reply) => {
      if (off) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There are no sample applications here.', request.id));
      }
      return {
        viewer: DEMO_VIEWER,
        items: demoMyApplications(now()).map((detail) => detail.application),
        demo: true,
      };
    },
  );

  app.get(
    '/v1/applications/sample/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleApplication',
        tags: ['applications'],
        summary:
          'One fictional application: the receipt, what was sent and its timeline. Demonstration content only.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: myApplicationDetailSchema }),
      },
    },
    async (request, reply) => {
      const detail = off
        ? undefined
        : demoMyApplications(now()).find(
            (candidate) => candidate.application.id === request.params.id,
          );
      if (!detail) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That application does not exist.', request.id));
      }
      return detail;
    },
  );
};
