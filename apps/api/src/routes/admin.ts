import type { AuditStore } from '@film/db';
import {
  adminOverviewSchema,
  auditQuerySchema,
  auditResponseSchema,
  buildError,
  staffCan,
  staffIdentitySchema,
  verificationCaseSchema,
  verificationDecisionSchema,
  verificationListSchema,
} from '@film/domain';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { recordAudit } from '../admin/audit';
import { VERIFICATION_TARGET_HOURS, createDemoVerificationCases, demoQueues } from '../demo/admin';
import { withErrorResponses } from '../schemas';

export interface AdminRouteOptions {
  audit: AuditStore;
  demoContent: 'on' | 'off';
  now?: () => Date;
}

/**
 * Agency admin API. Every route declares a staff permission, enforced by the access
 * policy before the handler runs. Decisions need a reason and are written to the
 * audit log BEFORE they take effect: if the record cannot be stored, nothing changes.
 */
export const adminRoutes: FastifyPluginAsyncZod<AdminRouteOptions> = async (app, options) => {
  const now = options.now ?? (() => new Date());
  // Demo queue, per API instance. Replaced by database tables with organizations (workstream 4).
  const cases = options.demoContent === 'on' ? createDemoVerificationCases(now()) : [];
  const demo = options.demoContent === 'on';

  app.get(
    '/admin/v1/me',
    {
      config: { access: { staff: 'overview.read' } },
      schema: {
        operationId: 'adminGetMe',
        tags: ['admin'],
        summary: 'The signed-in staff member and their permissions.',
        response: withErrorResponses({ 200: staffIdentitySchema }),
      },
    },
    async (request) => request.staff!,
  );

  app.get(
    '/admin/v1/overview',
    {
      config: { access: { staff: 'overview.read' } },
      schema: {
        operationId: 'adminGetOverview',
        tags: ['admin'],
        summary: 'Queue sizes and waiting times, limited to queues the role may work.',
        response: withErrorResponses({ 200: adminOverviewSchema }),
      },
    },
    async (request) => ({
      queues: demo ? demoQueues(request.staff!.permissions, cases, now()) : [],
      demo,
    }),
  );

  app.get(
    '/admin/v1/verification-cases',
    {
      config: { access: { staff: 'organizations.verify' } },
      schema: {
        operationId: 'adminListVerificationCases',
        tags: ['admin'],
        summary: 'Organization verification queue, longest-waiting first.',
        response: withErrorResponses({ 200: verificationListSchema }),
      },
    },
    async () => ({
      items: [...cases].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt)),
      targetHours: VERIFICATION_TARGET_HOURS,
      demo,
    }),
  );

  app.post(
    '/admin/v1/verification-cases/:id/decision',
    {
      config: { access: { staff: 'organizations.verify' } },
      schema: {
        operationId: 'adminDecideVerificationCase',
        tags: ['admin'],
        summary:
          'Approve or deny an organization. A reason is required and the decision is audited.',
        params: z.object({ id: z.string().min(1).max(64) }),
        body: verificationDecisionSchema,
        response: withErrorResponses({ 200: verificationCaseSchema }),
      },
    },
    async (request, reply) => {
      const item = cases.find((candidate) => candidate.id === request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This verification case does not exist.', request.id));
      }
      if (item.status !== 'pending') {
        return reply.code(409).send(
          buildError('CONFLICT', 'This case has already been decided.', request.id, {
            status: item.status,
          }),
        );
      }
      const staff = request.staff!;
      const { decision, reason } = request.body;
      try {
        await recordAudit(options.audit, request, staff, {
          action: 'verification.decide',
          target: { type: 'organization', id: item.organization.id, label: item.organization.name },
          reason,
          outcome: 'allowed',
          details: { decision, case: item.id },
        });
      } catch (error) {
        request.log.error({ err: error }, 'audit write failed; decision not applied');
        return reply
          .code(503)
          .send(
            buildError('SERVICE_UNAVAILABLE', 'The decision was not saved. Try again.', request.id),
          );
      }
      item.status = decision === 'approve' ? 'approved' : 'denied';
      item.decidedBy = staff.name;
      return item;
    },
  );

  app.get(
    '/admin/v1/audit-log',
    {
      config: { access: { staff: 'audit.read_own' } },
      schema: {
        operationId: 'adminListAuditLog',
        tags: ['admin'],
        summary:
          'Audit records, newest first. Roles without audit.read_all see only their own actions.',
        querystring: auditQuerySchema,
        response: withErrorResponses({ 200: auditResponseSchema }),
      },
    },
    async (request, reply) => {
      const staff = request.staff!;
      const { cursor, limit } = request.query;
      if (cursor !== undefined && !z.uuid().safeParse(cursor).success) {
        return reply
          .code(400)
          .send(buildError('VALIDATION_FAILED', 'The cursor is not valid.', request.id));
      }
      const all = staffCan(staff.role, 'audit.read_all');
      const rows = await options.audit.list({
        actorId: all ? undefined : staff.id,
        before: cursor,
        limit: limit + 1,
      });
      const page = rows.slice(0, limit);
      return {
        items: page.map((record) => ({ ...record, at: record.at.toISOString() })),
        scope: all ? ('all' as const) : ('own' as const),
        ...(rows.length > limit ? { nextCursor: page.at(-1)!.id } : {}),
      };
    },
  );
};
