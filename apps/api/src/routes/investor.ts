import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  buildError,
  investorOverviewSchema,
  investorProjectSchema,
  pitchRequestsSchema,
} from '@film/domain';
import { z } from 'zod';
import { demoInvestorOverview, demoInvestorProject, demoPitchRequests } from '../demo/investor';
import { withErrorResponses } from '../schemas';

export interface InvestorRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * The investor and project-partnership demonstration. Read-only: there is no route
 * that requests access, grants it, opens a document, starts an introduction or moves
 * money, and none may be added before the legal review (decision D12). The responses
 * are for fictional people; they read nothing about the caller and disappear when
 * demonstration content is off.
 */
export const investorRoutes: FastifyPluginAsyncZod<InvestorRouteOptions> = async (app, options) => {
  const now = options.now ?? (() => new Date());
  const off = options.demoContent !== 'on';

  app.get(
    '/v1/investor/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleInvestorOverview',
        tags: ['investor'],
        summary:
          'A fictional approved partner’s projects, access requests and introductions. Demonstration content only; carries no amounts or offers.',
        response: withErrorResponses({ 200: investorOverviewSchema }),
      },
    },
    async (request, reply) => {
      if (off) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There is no sample investor view here.', request.id));
      }
      return demoInvestorOverview(now());
    },
  );

  app.get(
    '/v1/investor/sample/projects/:projectId',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleInvestorProject',
        tags: ['investor'],
        summary:
          'One fictional project as the fictional partner may see it. The document room is included only where access is granted and has not ended.',
        params: z.object({ projectId: z.string().min(1).max(80) }),
        response: withErrorResponses({ 200: investorProjectSchema }),
      },
    },
    async (request, reply) => {
      const project = off ? null : demoInvestorProject(request.params.projectId, now());
      if (!project) {
        // The same answer for a project that does not exist and one not open to partners.
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That project is not available.', request.id));
      }
      return project;
    },
  );

  app.get(
    '/v1/studio/sample/pitch-requests',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSamplePitchRequests',
        tags: ['investor'],
        summary:
          'A fictional project owner’s view of who has asked to read their pitch. Demonstration content only.',
        response: withErrorResponses({ 200: pitchRequestsSchema }),
      },
    },
    async (request, reply) => {
      if (off) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There are no sample pitch requests here.', request.id));
      }
      return demoPitchRequests(now());
    },
  );
};
