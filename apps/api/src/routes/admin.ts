import type { AuditStore } from '@film/db';
import {
  adminOverviewSchema,
  auditQuerySchema,
  auditResponseSchema,
  accountActionSchema,
  accountStatusAfter,
  accountStatusLabel,
  approvalBlocker,
  buildError,
  byLongestWaiting,
  contentReportListSchema,
  contentReportSchema,
  listingDecisionSchema,
  listingReviewListSchema,
  listingReviewCaseSchema,
  listingStatusAfter,
  maskEmail,
  matchesPerson,
  memberAccountDetailSchema,
  memberAccountListSchema,
  partnerOrganizationDetailSchema,
  partnerOrganizationListSchema,
  peopleQuerySchema,
  RIGHTS_COMPLAINT_TARGET_HOURS,
  rightsComplaintListSchema,
  rightsComplaintSchema,
  rightsDecisionSchema,
  rightsStatusAfter,
  seatRemovalBlocker,
  seatRemovalSchema,
  seatRoleLabel,
  seatsInUse,
  takedownBlocker,
  LISTING_REVIEW_TARGET_HOURS,
  REPORT_REVIEW_TARGET_HOURS,
  reportDecisionSchema,
  reportStatusAfter,
  staffCan,
  submissionFlagDecisionSchema,
  submissionFlagListSchema,
  submissionFlagSchema,
  submissionFlagStatusAfter,
  SUBMISSION_FLAG_TARGET_HOURS,
  staffIdentitySchema,
  verificationCaseSchema,
  verificationDecisionSchema,
  verificationListSchema,
} from '@film/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { recordAudit, type AuditEvent } from '../admin/audit';
import { createDemoAccounts, createDemoSubmissionFlags, type DemoAccount } from '../demo/accounts';
import {
  VERIFICATION_TARGET_HOURS,
  createDemoListingCases,
  createDemoReports,
  createDemoVerificationCases,
  demoQueues,
} from '../demo/admin';
import { createDemoPartnerOrganizations, createDemoRightsComplaints } from '../demo/partners';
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
  const accounts = options.demoContent === 'on' ? createDemoAccounts(now()) : [];
  const flags = options.demoContent === 'on' ? createDemoSubmissionFlags(now()) : [];
  const partners = options.demoContent === 'on' ? createDemoPartnerOrganizations(now()) : [];
  const complaints = options.demoContent === 'on' ? createDemoRightsComplaints(now()) : [];
  const demo = options.demoContent === 'on';

  /** What leaves the server about an account: the address is masked, always. */
  const publicAccount = ({ fullEmail, history: _history, ...account }: DemoAccount) => ({
    ...account,
    email: maskEmail(fullEmail),
  });
  const accountDetail = ({ fullEmail, ...account }: DemoAccount) => ({
    ...account,
    email: maskEmail(fullEmail),
  });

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
        ? demoQueues(
            request.staff!.permissions,
            { cases, listings, reports, flags, complaints },
            now(),
          )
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
    '/admin/v1/people',
    {
      config: { access: { staff: 'people.read' } },
      schema: {
        operationId: 'adminListPeople',
        tags: ['admin'],
        summary:
          'Member accounts by name. Search by part of a name or by a whole email address. Addresses are returned masked.',
        querystring: peopleQuerySchema,
        response: withErrorResponses({ 200: memberAccountListSchema }),
      },
    },
    async (request) => {
      const { q, status } = request.query;
      const items = accounts
        .filter((account) => matchesPerson(account, account.fullEmail, q))
        .filter((account) => !status || account.status === status)
        .map(publicAccount);
      return { items, total: items.length, demo };
    },
  );

  app.get(
    '/admin/v1/people/:id',
    {
      config: { access: { staff: 'people.read' } },
      schema: {
        operationId: 'adminGetPerson',
        tags: ['admin'],
        summary:
          "One member account's standing and history. Opening it is recorded in the audit log.",
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: memberAccountDetailSchema }),
      },
    },
    async (request, reply) => {
      const account = accounts.find((candidate) => candidate.id === request.params.id);
      if (!account) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This account does not exist.', request.id));
      }
      return audited(
        request,
        reply,
        { action: 'person.view', target: { type: 'person', id: account.id, label: account.name } },
        () => accountDetail(account),
      );
    },
  );

  app.post(
    '/admin/v1/people/:id/action',
    {
      config: { access: { staff: 'people.act' } },
      schema: {
        operationId: 'adminActOnPerson',
        tags: ['admin'],
        summary:
          'Restrict, suspend or reinstate a member account. A reason is required and the action is audited.',
        params: z.object({ id: z.string().min(1).max(64) }),
        body: accountActionSchema,
        response: withErrorResponses({ 200: memberAccountDetailSchema }),
      },
    },
    async (request, reply) => {
      const account = accounts.find((candidate) => candidate.id === request.params.id);
      if (!account) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This account does not exist.', request.id));
      }
      const { action, reason } = request.body;
      const next = accountStatusAfter(account.status, action);
      if (!next) {
        return reply
          .code(409)
          .send(
            buildError(
              'CONFLICT',
              `This account is ${accountStatusLabel(account.status).toLowerCase()}, so that action does not apply.`,
              request.id,
              { status: account.status },
            ),
          );
      }
      return audited(
        request,
        reply,
        {
          action: `person.${action}`,
          target: { type: 'person', id: account.id, label: account.name },
          reason,
          details: { from: account.status, to: next },
        },
        () => {
          account.status = next;
          account.history.unshift({
            at: now().toISOString(),
            action,
            by: request.staff!.name,
            reason,
          });
          return accountDetail(account);
        },
      );
    },
  );

  app.get(
    '/admin/v1/submission-flags',
    {
      config: { access: { staff: 'submissions.oversee' } },
      schema: {
        operationId: 'adminListSubmissionFlags',
        tags: ['admin'],
        summary:
          'Submissions that need a look, longest-waiting first. Facts about each submission only: the work itself is never returned.',
        response: withErrorResponses({ 200: submissionFlagListSchema }),
      },
    },
    async () => ({
      items: byLongestWaiting(
        flags,
        (item) => item.status === 'open',
        (item) => item.raisedAt,
      ),
      targetHours: SUBMISSION_FLAG_TARGET_HOURS,
      demo,
    }),
  );

  app.post(
    '/admin/v1/submission-flags/:id/decision',
    {
      config: { access: { staff: 'submissions.oversee' } },
      schema: {
        operationId: 'adminDecideSubmissionFlag',
        tags: ['admin'],
        summary:
          "End the recipient's access to a submitted work, or close the flag with no action. A reason is required and the decision is audited.",
        params: z.object({ id: z.string().min(1).max(64) }),
        body: submissionFlagDecisionSchema,
        response: withErrorResponses({ 200: submissionFlagSchema }),
      },
    },
    async (request, reply) => {
      const item = flags.find((candidate) => candidate.id === request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This flag does not exist.', request.id));
      }
      if (item.status !== 'open') {
        return reply.code(409).send(
          buildError('CONFLICT', 'This flag has already been decided.', request.id, {
            status: item.status,
          }),
        );
      }
      const { decision, reason } = request.body;
      return audited(
        request,
        reply,
        {
          action: 'submission.decide',
          target: { type: 'submission', id: item.submission.id, label: item.submission.title },
          reason,
          details: { decision, flag: item.id, kind: item.kind },
        },
        () => {
          item.status = submissionFlagStatusAfter(decision);
          if (decision === 'end_access') item.submission.seatsWithAccess = 0;
          item.decidedBy = request.staff!.name;
          return item;
        },
      );
    },
  );

  app.get(
    '/admin/v1/partner-organizations',
    {
      config: { access: { staff: 'seats.manage' } },
      schema: {
        operationId: 'adminListPartnerOrganizations',
        tags: ['admin'],
        summary:
          'Partner organizations with their verification state and how many seats are in use.',
        response: withErrorResponses({ 200: partnerOrganizationListSchema }),
      },
    },
    async () => ({
      items: partners.map(({ seats: _seats, ...organization }) => organization),
      demo,
    }),
  );

  app.get(
    '/admin/v1/partner-organizations/:id',
    {
      config: { access: { staff: 'seats.manage' } },
      schema: {
        operationId: 'adminGetPartnerOrganization',
        tags: ['admin'],
        summary: 'One partner organization and who holds each of its seats.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: partnerOrganizationDetailSchema }),
      },
    },
    async (request, reply) => {
      const organization = partners.find((candidate) => candidate.id === request.params.id);
      if (!organization) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This organization does not exist.', request.id));
      }
      return organization;
    },
  );

  app.post(
    '/admin/v1/partner-organizations/:id/seat-removal',
    {
      config: { access: { staff: 'seats.manage' } },
      schema: {
        operationId: 'adminRemovePartnerSeat',
        tags: ['admin'],
        summary:
          "Take away one person's seat in an organization. The only owner seat cannot be removed. A reason is required and the removal is audited. Staff cannot grant seats or change roles.",
        params: z.object({ id: z.string().min(1).max(64) }),
        body: seatRemovalSchema,
        response: withErrorResponses({ 200: partnerOrganizationDetailSchema }),
      },
    },
    async (request, reply) => {
      const organization = partners.find((candidate) => candidate.id === request.params.id);
      const seat = organization?.seats.find((candidate) => candidate.id === request.body.seatId);
      if (!organization || !seat) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This seat does not exist.', request.id));
      }
      const blocker = seatRemovalBlocker(organization.seats, seat.id);
      if (blocker) {
        return reply.code(409).send(
          buildError('CONFLICT', blocker, request.id, {
            status: seat.status === 'removed' ? 'removed' : 'only_owner',
          }),
        );
      }
      return audited(
        request,
        reply,
        {
          action: 'seat.remove',
          target: { type: 'organization', id: organization.id, label: organization.name },
          reason: request.body.reason,
          details: { seat: seat.id, holder: seat.name, role: seatRoleLabel(seat.role) },
        },
        () => {
          seat.status = 'removed';
          seat.removedBy = request.staff!.name;
          organization.seatsUsed = seatsInUse(organization.seats);
          return organization;
        },
      );
    },
  );

  app.get(
    '/admin/v1/rights-complaints',
    {
      config: { access: { staff: 'ip.review' } },
      schema: {
        operationId: 'adminListRightsComplaints',
        tags: ['admin'],
        summary:
          "Rights complaints, longest-waiting first. The complainant's contact details are never returned.",
        response: withErrorResponses({ 200: rightsComplaintListSchema }),
      },
    },
    async () => ({
      items: byLongestWaiting(
        complaints,
        (item) => item.status === 'open',
        (item) => item.receivedAt,
      ),
      targetHours: RIGHTS_COMPLAINT_TARGET_HOURS,
      demo,
    }),
  );

  app.post(
    '/admin/v1/rights-complaints/:id/decision',
    {
      config: { access: { staff: 'ip.review' } },
      schema: {
        operationId: 'adminDecideRightsComplaint',
        tags: ['admin'],
        summary:
          'Take the item down, ask the complainant for more information, or reject the complaint. An item is only taken down on a confirmed complaint. A reason is required and the decision is audited.',
        params: z.object({ id: z.string().min(1).max(64) }),
        body: rightsDecisionSchema,
        response: withErrorResponses({ 200: rightsComplaintSchema }),
      },
    },
    async (request, reply) => {
      const item = complaints.find((candidate) => candidate.id === request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This complaint does not exist.', request.id));
      }
      if (item.status !== 'open') {
        return reply.code(409).send(
          buildError('CONFLICT', 'This complaint has already been decided.', request.id, {
            status: item.status,
          }),
        );
      }
      const { decision, reason } = request.body;
      const blocker = decision === 'remove' ? takedownBlocker(item) : null;
      if (blocker) {
        return reply
          .code(409)
          .send(buildError('CONFLICT', blocker, request.id, { status: 'statement_unconfirmed' }));
      }
      return audited(
        request,
        reply,
        {
          action: 'rights.decide',
          target: { type: item.subject.type, id: item.subject.id, label: item.subject.label },
          reason,
          details: { decision, complaint: item.id, claim: item.claimType },
        },
        () => {
          item.status = rightsStatusAfter(decision);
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
