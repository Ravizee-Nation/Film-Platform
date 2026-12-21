import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  applicantBoardSchema,
  applicantDetailSchema,
  buildError,
  membershipsResponseSchema,
  organizationInboxSchema,
  organizationThreadSchema,
  shortlistDetailSchema,
  shortlistsResponseSchema,
  workspaceQuerySchema,
  workspaceReportSchema,
  workspaceSchema,
} from '@film/domain';
import { z } from 'zod';
import {
  DEMO_WORKSPACE_VIEWER,
  demoApplicantBoard,
  demoApplicantDetail,
  demoMemberships,
  demoOrganizationInbox,
  demoOrganizationThread,
  demoShortlist,
  demoShortlists,
  demoWorkspace,
  demoWorkspaceReport,
} from '../demo/workspace';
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

  const id = z.string().min(1).max(64);

  app.get(
    '/v1/workspace/sample/:organizationId/listings/:listingId/applicants',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleApplicants',
        tags: ['workspace'],
        summary:
          'Everyone who applied to one fictional listing, prepared for a seat. Demonstration content only.',
        params: z.object({ organizationId: id, listingId: id }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: applicantBoardSchema }),
      },
    },
    async (request, reply) => {
      const { organizationId, listingId } = request.params;
      const board = off
        ? undefined
        : demoApplicantBoard(organizationId, listingId, request.query.as, now());
      if (!board) {
        // One answer for an unknown organization, no seat, and another organization's listing.
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That listing does not exist.', request.id));
      }
      return board;
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId/listings/:listingId/applicants/:applicantId',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleApplicant',
        tags: ['workspace'],
        summary:
          'One fictional application: what was sent to the listing, and the team’s notes. Demonstration content only.',
        params: z.object({ organizationId: id, listingId: id, applicantId: id }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: applicantDetailSchema }),
      },
    },
    async (request, reply) => {
      const { organizationId, listingId, applicantId } = request.params;
      const detail = off
        ? undefined
        : demoApplicantDetail(organizationId, listingId, applicantId, request.query.as, now());
      if (!detail) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That application does not exist.', request.id));
      }
      return detail;
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId/shortlists',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleShortlists',
        tags: ['workspace'],
        summary: 'One fictional organization’s shortlists. Demonstration content only.',
        params: z.object({ organizationId: id }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: shortlistsResponseSchema }),
      },
    },
    async (request, reply) => {
      const shortlists = off
        ? undefined
        : demoShortlists(request.params.organizationId, request.query.as, now());
      if (!shortlists) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That workspace does not exist.', request.id));
      }
      return shortlists;
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId/shortlists/:shortlistId',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleShortlist',
        tags: ['workspace'],
        summary: 'One fictional shortlist and the people on it. Demonstration content only.',
        params: z.object({ organizationId: id, shortlistId: z.string().min(1).max(96) }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: shortlistDetailSchema }),
      },
    },
    async (request, reply) => {
      const { organizationId, shortlistId } = request.params;
      const shortlist = off
        ? undefined
        : demoShortlist(organizationId, shortlistId, request.query.as, now());
      if (!shortlist) {
        // One answer for no seat, an unknown list and another organization's list.
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That shortlist does not exist.', request.id));
      }
      return shortlist;
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId/inbox',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleOrganizationInbox',
        tags: ['workspace'],
        summary:
          'One fictional organization’s conversations with people. Demonstration content only.',
        params: z.object({ organizationId: id }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: organizationInboxSchema }),
      },
    },
    async (request, reply) => {
      const inbox = off
        ? undefined
        : demoOrganizationInbox(request.params.organizationId, request.query.as, now());
      if (!inbox) {
        // One answer for an unknown organization, no seat, and a seat that may not contact people.
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That inbox does not exist.', request.id));
      }
      return inbox;
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId/inbox/:threadId',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleOrganizationThread',
        tags: ['workspace'],
        summary: 'One fictional conversation between an organization and a person.',
        params: z.object({ organizationId: id, threadId: z.string().min(1).max(128) }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: organizationThreadSchema }),
      },
    },
    async (request, reply) => {
      const { organizationId, threadId } = request.params;
      const found = off
        ? undefined
        : demoOrganizationThread(organizationId, threadId, request.query.as, now());
      if (!found) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That conversation does not exist.', request.id));
      }
      return found;
    },
  );

  app.get(
    '/v1/workspace/sample/:organizationId/reports',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getSampleWorkspaceReport',
        tags: ['workspace'],
        summary:
          'Counts for one fictional organization’s listings. Numbers only. Demonstration content only.',
        params: z.object({ organizationId: id }),
        querystring: workspaceQuerySchema,
        response: withErrorResponses({ 200: workspaceReportSchema }),
      },
    },
    async (request, reply) => {
      const report = off
        ? undefined
        : demoWorkspaceReport(request.params.organizationId, request.query.as, now());
      if (!report) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'That report does not exist.', request.id));
      }
      return report;
    },
  );
};
