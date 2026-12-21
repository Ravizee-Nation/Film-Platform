import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  buildError,
  membershipsResponseSchema,
  workspaceQuerySchema,
  workspaceSchema,
} from '@film/domain';
import { z } from 'zod';
import { DEMO_WORKSPACE_VIEWER, demoMemberships, demoWorkspace } from '../demo/workspace';
import { withErrorResponses } from '../schemas';

export interface WorkspaceRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * The partner workspace. Until members and organizations have accounts there are
 * no real seats, so these endpoints serve one fictional person's seats in two
 * invented organizations. They are public because they hold no real data, and they
 * disappear when demonstration content is off.
 *
 * `as` chooses which seat the response is prepared for, so each seat's view can be
 * reviewed. It is a demonstration viewpoint, not access control: with real
 * accounts the seat comes from the signed-in member's record, never from the
 * request. What it does show is real: the API, not the app, leaves out what a
 * seat may not see.
 */
export const workspaceRoutes: FastifyPluginAsyncZod<WorkspaceRouteOptions> = async (
  app,
  options,
) => {
  const now = options.now ?? (() => new Date());
  const off = options.demoContent !== 'on';

  app.get(
    '/v1/workspace/sample',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleMemberships',
        tags: ['workspace'],
        summary:
          'The organizations a fictional person holds a seat in. Demonstration content only.',
        response: withErrorResponses({ 200: membershipsResponseSchema }),
      },
    },
    async (request, reply) => {
      if (off) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'There is no sample workspace here.', request.id));
      }
      return { viewer: DEMO_WORKSPACE_VIEWER, memberships: demoMemberships() };
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleWorkspace',
        tags: ['workspace'],
        summary:
          'One fictional organization’s workspace, prepared for a seat. Demonstration content only.',
        params: z.object({ organizationId: z.string().min(1).max(64) }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: workspaceSchema }),
      },
    },
    async (request, reply) => {
      const workspace = off
        ? undefined
        : demoWorkspace(request.params.organizationId, request.query.as, now());
      if (!workspace) {
        // The same answer whether the organization does not exist or the viewer
        // holds no seat in it, so the response reveals nothing about either.
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That workspace does not exist.', request.id));
      }
      return workspace;
    },
  );
};
