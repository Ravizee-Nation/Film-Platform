import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { accountOverviewSchema, buildError } from '@film/domain';
import { demoAccount } from '../demo/account';
import { withErrorResponses } from '../schemas';

export interface AccountRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * Account settings. Until members have accounts there is no "my account": the only
 * endpoint serves a fictional member's overview so the settings screens can be
 * reviewed. It reads nothing about the caller, changes nothing, and disappears when
 * demonstration content is off. It is not an authentication route.
 */
export const accountRoutes: FastifyPluginAsyncZod<AccountRouteOptions> = async (app, options) => {
  const now = options.now ?? (() => new Date());
  app.get(
    '/v1/account/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleAccount',
        tags: ['account'],
        summary:
          'A fictional member’s account overview: how they sign in and where. Demonstration content only; not the caller’s account.',
        response: withErrorResponses({ 200: accountOverviewSchema }),
      },
    },
    async (request, reply) => {
      if (options.demoContent !== 'on') {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There is no sample account here.', request.id));
      }
      return demoAccount(now());
    },
  );
};
