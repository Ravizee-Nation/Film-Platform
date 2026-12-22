import type { AuditStore } from '@film/db';
import {
  adminOverviewSchema,
  auditQuerySchema,
  auditResponseSchema,
  approvalBlocker,
  buildError,
  byLongestWaiting,
  contentReportListSchema,
  contentReportSchema,
  listingDecisionSchema,
  listingReviewListSchema,
  listingReviewCaseSchema,
  listingStatusAfter,
  LISTING_REVIEW_TARGET_HOURS,
  REPORT_REVIEW_TARGET_HOURS,
  reportDecisionSchema,
  reportStatusAfter,
  staffCan,
  staffIdentitySchema,
  verificationCaseSchema,
  verificationDecisionSchema,
  verificationListSchema,
} from '@film/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { recordAudit, type AuditEvent } from '../admin/audit';
import {
  VERIFICATION_TARGET_HOURS,
  createDemoListingCases,
  createDemoReports,
  createDemoVerificationCases,
  demoQueues,
} from '../demo/admin';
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
  const listings = options.demoContent === 'on' ? createDemoListingCases(now()) : [];
  const reports = options.demoContent === 'on' ? createDemoReports(now()) : [];
  const demo = options.demoContent === 'on';

  /** An organization counts as verified once its verification case here is approved. */
  const withLiveVerification = (item: (typeof listings)[number]) => ({
    ...item,
    organization: {
      ...item.organization,
      verified:
        item.organization.verified ||
        cases.some(
          (candidate) =>
            candidate.organization.id === item.organization.id && candidate.status === 'approved',
        ),
    },
  });

  /**
   * Writes the audit record, then applies the change. If the record cannot be stored the
   * change is not applied and the caller is told nothing was saved.
   */
  async function audited<T>(
    request: FastifyRequest,
    reply: FastifyReply,
    event: Omit<AuditEvent, 'outcome'>,
    apply: () => T,
  ) {
    try {
      await recordAudit(options.audit, request, request.staff!, { ...event, outcome: 'allowed' });
    } catch (error) {
      request.log.error({ err: error }, 'audit write failed; decision not applied');
      return reply
        .code(503)
        .send(
          buildError('SERVICE_UNAVAILABLE', 'The decision was not saved. Try again.', request.id),
        );
    }
    return apply();
  }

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
      queues: demo
        ? demoQueues(request.staff!.permissions, { cases, listings, reports }, now())
        : [],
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
      const { decision, reason } = request.body;
      return audited(
        request,
        reply,
        {
          action: 'verification.decide',
          target: { type: 'organization', id: item.organization.id, label: item.organization.name },
          reason,
          details: { decision, case: item.id },
        },
        () => {
          item.status = decision === 'approve' ? 'approved' : 'denied';
          item.decidedBy = request.staff!.name;
          return item;
        },
      );
    },
  );

  app.get(
    '/admin/v1/listing-reviews',
    {
      config: { access: { staff: 'listings.review' } },
      schema: {
        operationId: 'adminListListingReviews',
        tags: ['admin'],
        summary: 'Partner listings awaiting agency approval, longest-waiting first.',
        response: withErrorResponses({ 200: listingReviewListSchema }),
      },
    },
    async () => ({
      items: byLongestWaiting(
        listings.map(withLiveVerification),
        (item) => item.status === 'pending',
        (item) => item.submittedAt,
      ),
      targetHours: LISTING_REVIEW_TARGET_HOURS,
      demo,
    }),
  );

  app.post(
    '/admin/v1/listing-reviews/:id/decision',
    {
      config: { access: { staff: 'listings.review' } },
      schema: {
        operationId: 'adminDecideListingReview',
        tags: ['admin'],
        summary:
          'Approve a listing, send it back for changes, or reject it. A reason is required and the decision is audited. A listing from an unverified organization cannot be approved.',
        params: z.object({ id: z.string().min(1).max(64) }),
        body: listingDecisionSchema,
        response: withErrorResponses({ 200: listingReviewCaseSchema }),
      },
    },
    async (request, reply) => {
      const item = listings.find((candidate) => candidate.id === request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This listing review does not exist.', request.id));
      }
      if (item.status !== 'pending') {
        return reply.code(409).send(
          buildError('CONFLICT', 'This listing has already been decided.', request.id, {
            status: item.status,
          }),
        );
      }
      const { decision, reason } = request.body;
      const blocker = decision === 'approve' ? approvalBlocker(withLiveVerification(item)) : null;
      if (blocker) {
        return reply
          .code(409)
          .send(buildError('CONFLICT', blocker, request.id, { status: 'organization_unverified' }));
      }
      return audited(
        request,
        reply,
        {
          action: 'listing.decide',
          target: { type: 'listing', id: item.listing.id, label: item.listing.title },
          reason,
          details: { decision, case: item.id, organization: item.organization.id },
        },
        () => {
          item.status = listingStatusAfter(decision);
          item.decidedBy = request.staff!.name;
          return withLiveVerification(item);
        },
      );
    },
  );

  app.get(
    '/admin/v1/content-reports',
    {
      config: { access: { staff: 'reports.review' } },
      schema: {
        operationId: 'adminListContentReports',
        tags: ['admin'],
        summary:
          'Reported posts, profiles, messages and listings, longest-waiting first. Reporters are never named.',
        response: withErrorResponses({ 200: contentReportListSchema }),
      },
    },
    async () => ({
      items: byLongestWaiting(
        reports,
        (item) => item.status === 'open',
        (item) => item.firstReportedAt,
      ),
      targetHours: REPORT_REVIEW_TARGET_HOURS,
      demo,
    }),
  );

  app.post(
    '/admin/v1/content-reports/:id/decision',
    {
      config: { access: { staff: 'reports.review' } },
      schema: {
        operationId: 'adminDecideContentReport',
        tags: ['admin'],
        summary:
          'Close a report with no action or remove the reported content. A reason is required and the decision is audited.',
        params: z.object({ id: z.string().min(1).max(64) }),
        body: reportDecisionSchema,
        response: withErrorResponses({ 200: contentReportSchema }),
      },
    },
    async (request, reply) => {
      const item = reports.find((candidate) => candidate.id === request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This report does not exist.', request.id));
      }
      if (item.status !== 'open') {
        return reply.code(409).send(
          buildError('CONFLICT', 'This report has already been decided.', request.id, {
            status: item.status,
          }),
        );
      }
      const { decision, reason } = request.body;
      return audited(
        request,
        reply,
        {
          action: 'report.decide',
          target: { type: item.subject.type, id: item.subject.id, label: item.subject.label },
          reason,
          details: { decision, case: item.id, category: item.category },
        },
        () => {
          item.status = reportStatusAfter(decision);
          item.decidedBy = request.staff!.name;
          return item;
        },
      );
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
