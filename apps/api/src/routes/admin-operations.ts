import type { AuditStore } from '@film/db';
import {
  LISTING_REVIEW_TARGET_HOURS,
  REASON_MIN_LENGTH,
  REPORT_REVIEW_TARGET_HOURS,
  RIGHTS_COMPLAINT_TARGET_HOURS,
  SUBMISSION_FLAG_TARGET_HOURS,
  INSIGHT_SMALL_COUNT,
  announcementDraftSchema,
  announcementListSchema,
  announcementNext,
  announcementSchema,
  announcementWithdrawalSchema,
  appealBlocker,
  appealDecisionSchema,
  buildError,
  byLongestWaiting,
  byNewestAnnouncement,
  insightsSchema,
  partnerStatusDecisionSchema,
  platformSettingsSchema,
  profileReviewDecisionSchema,
  staffCaseListSchema,
  staffCaseOutcome,
  staffCaseSchema,
  staffDirectorySchema,
  staffQueues,
  supportDecisionSchema,
  systemStatusSchema,
  type Announcement,
  type StaffCase,
  type StaffQueueKey,
} from '@film/domain';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { v7 as uuidv7 } from 'uuid';
import { z } from 'zod';
import { recordAudit } from '../admin/audit';
import { auditedWith } from '../admin/audited';
import type { AdminQueues } from '../admin/state';
import { VERIFICATION_TARGET_HOURS } from '../demo/admin';
import { createDemoAnnouncements, demoInsights, demoStaffDirectory } from '../demo/operations';
import { withErrorResponses } from '../schemas';

export interface AdminOperationsOptions {
  audit: AuditStore;
  demoContent: 'on' | 'off';
  queues: AdminQueues;
  apiVersion: string;
  environment: string;
  adminPreview: 'on' | 'off';
  pingDatabase: () => Promise<void>;
  now?: () => Date;
}

const idParams = z.object({ id: z.string().min(1).max(64) });

/**
 * The operational admin modules: profile review, support, announcements, insights,
 * system health, staff roles and settings. Same rules as the rest of the admin API:
 * a staff permission on every route, and changes audited before they apply.
 */
export const adminOperationsRoutes: FastifyPluginAsyncZod<AdminOperationsOptions> = async (
  app,
  options,
) => {
  const now = options.now ?? (() => new Date());
  const demo = options.demoContent === 'on';
  const audited = auditedWith(options.audit);
  const announcements: Announcement[] = demo ? createDemoAnnouncements(now()) : [];

  const queue = <Body extends { decision: string; reason: string }>(config: {
    key: StaffQueueKey;
    path: string;
    name: string;
    what: string;
    action: string;
    targetType: string;
    items: StaffCase[];
    body: z.ZodType<Body>;
    /** Why this staff member may not decide this case, or null. Refusals are audited. */
    blocker?: (item: StaffCase, staffId: string) => string | null;
    summary?: string;
  }) => {
    const { permission, targetHours } = staffQueues[config.key];
    app.get(
      `/admin/v1/${config.path}`,
      {
        config: { access: { staff: permission } },
        schema: {
          operationId: `adminList${config.name}s`,
          tags: ['admin'],
          summary: `${config.what}, longest-waiting first. No contact details or private content.`,
          response: withErrorResponses({ 200: staffCaseListSchema }),
        },
      },
      async () => ({
        items: byLongestWaiting(
          config.items,
          (item) => item.status === 'open',
          (item) => item.openedAt,
        ),
        targetHours,
        demo,
      }),
    );
    app.post(
      `/admin/v1/${config.path}/:id/decision`,
      {
        config: { access: { staff: permission } },
        schema: {
          operationId: `adminDecide${config.name}`,
          tags: ['admin'],
          summary:
            config.summary ??
            'Records a decision. A reason is required and the decision is audited.',
          params: idParams,
          body: config.body,
          response: withErrorResponses({ 200: staffCaseSchema }),
        },
      },
      async (request, reply) => {
        const item = config.items.find((candidate) => candidate.id === request.params.id);
        if (!item) {
          return reply
            .code(404)
            .send(buildError('NOT_FOUND', 'This case does not exist.', request.id));
        }
        if (item.status !== 'open') {
          return reply.code(409).send(
            buildError('CONFLICT', 'This case has already been decided.', request.id, {
              status: item.status,
            }),
          );
        }
        const { decision, reason } = request.body as Body;
        const blocker = config.blocker?.(item, request.staff!.id) ?? null;
        if (blocker) {
          try {
            await recordAudit(options.audit, request, request.staff!, {
              action: config.action,
              outcome: 'denied',
              target: { type: config.targetType, id: item.id, label: item.title },
              details: { decision, refused: 'same_reviewer' },
            });
          } catch (error) {
            request.log.error({ err: error }, 'could not audit a refused decision');
          }
          return reply
            .code(409)
            .send(buildError('CONFLICT', blocker, request.id, { status: 'same_reviewer' }));
        }
        return audited(
          request,
          reply,
          {
            action: config.action,
            target: { type: config.targetType, id: item.id, label: item.title },
            reason,
            details: { decision },
          },
          () => {
            item.status = staffCaseOutcome(config.key, decision)!.status;
            item.decidedBy = request.staff!.name;
            return item;
          },
        );
      },
    );
  };

  queue({
    key: 'profiles',
    path: 'profile-reviews',
    name: 'ProfileReview',
    what: 'Public profiles flagged for a manual check',
    action: 'profile.review',
    targetType: 'profile',
    items: options.queues.profiles,
    body: profileReviewDecisionSchema,
  });
  queue({
    key: 'support',
    path: 'support-requests',
    name: 'SupportRequest',
    what: 'Support requests',
    action: 'support.decide',
    targetType: 'support_request',
    items: options.queues.support,
    body: supportDecisionSchema,
  });
  queue({
    key: 'appeals',
    path: 'appeals',
    name: 'Appeal',
    what: 'Appeals against staff decisions',
    action: 'appeal.decide',
    targetType: 'appeal',
    items: options.queues.appeals,
    body: appealDecisionSchema,
    blocker: appealBlocker,
    summary:
      'Upholds or reverses a staff decision. The person who made the original decision may not decide its appeal; the attempt is refused and audited. A reason is required.',
  });
  queue({
    key: 'partner_status',
    path: 'partner-status-requests',
    name: 'PartnerStatusRequest',
    what: 'Requests for partner status (investors, sponsors and strategic partners)',
    action: 'partner_status.decide',
    targetType: 'partner_status_request',
    items: options.queues.partnerStatus,
    body: partnerStatusDecisionSchema,
    summary:
      'Approves, declines or asks for more information on a partner status request. Approval permits no transaction. A reason is required and the decision is audited.',
  });

  app.get(
    '/admin/v1/announcements',
    {
      config: { access: { staff: 'news.publish' } },
      schema: {
        operationId: 'adminListAnnouncements',
        tags: ['admin'],
        summary: 'Agency announcements: drafts, published and withdrawn, newest first.',
        response: withErrorResponses({ 200: announcementListSchema }),
      },
    },
    async () => ({ items: byNewestAnnouncement(announcements), demo }),
  );

  app.post(
    '/admin/v1/announcements',
    {
      config: { access: { staff: 'news.publish' } },
      schema: {
        operationId: 'adminDraftAnnouncement',
        tags: ['admin'],
        summary: 'Saves a new announcement as a draft. Nothing is published.',
        body: announcementDraftSchema,
        response: withErrorResponses({ 201: announcementSchema }),
      },
    },
    async (request, reply) => {
      // Named fields, not a spread: only these three values come from the request.
      const { title, body, audience } = request.body;
      const item: Announcement = {
        title,
        body,
        audience,
        id: `an-${uuidv7()}`,
        status: 'draft',
        author: request.staff!.name,
        createdAt: now().toISOString(),
        synthetic: false,
      };
      return audited(
        request,
        reply,
        {
          action: 'announcement.draft',
          target: { type: 'announcement', id: item.id, label: item.title },
          details: { audience: item.audience },
        },
        () => {
          announcements.push(item);
          return reply.code(201).send(item);
        },
      );
    },
  );

  const find = (id: string) => announcements.find((candidate) => candidate.id === id);
  const wrongState = (status: Announcement['status'], requestId: string) => {
    if (status === 'withdrawn') {
      return buildError(
        'CONFLICT',
        'This announcement was withdrawn and cannot be changed.',
        requestId,
        { status: 'withdrawn' },
      );
    }
    return status === 'draft'
      ? buildError('CONFLICT', 'This announcement is still a draft.', requestId, {
          status: 'draft',
        })
      : buildError('CONFLICT', 'This announcement is already published.', requestId, {
          status: 'published',
        });
  };

  app.post(
    '/admin/v1/announcements/:id/publication',
    {
      config: { access: { staff: 'news.publish' } },
      schema: {
        operationId: 'adminPublishAnnouncement',
        tags: ['admin'],
        summary: 'Publishes a draft announcement. Audited.',
        params: idParams,
        response: withErrorResponses({ 200: announcementSchema }),
      },
    },
    async (request, reply) => {
      const item = find(request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This announcement does not exist.', request.id));
      }
      if (announcementNext(item.status) !== 'publish') {
        return reply.code(409).send(wrongState(item.status, request.id));
      }
      return audited(
        request,
        reply,
        {
          action: 'announcement.publish',
          target: { type: 'announcement', id: item.id, label: item.title },
          details: { audience: item.audience },
        },
        () => {
          item.status = 'published';
          item.publishedAt = now().toISOString();
          item.publishedBy = request.staff!.name;
          return item;
        },
      );
    },
  );

  app.post(
    '/admin/v1/announcements/:id/withdrawal',
    {
      config: { access: { staff: 'news.publish' } },
      schema: {
        operationId: 'adminWithdrawAnnouncement',
        tags: ['admin'],
        summary: 'Withdraws a published announcement. A reason is required. Audited.',
        params: idParams,
        body: announcementWithdrawalSchema,
        response: withErrorResponses({ 200: announcementSchema }),
      },
    },
    async (request, reply) => {
      const item = find(request.params.id);
      if (!item) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This announcement does not exist.', request.id));
      }
      if (announcementNext(item.status) !== 'withdraw') {
        return reply.code(409).send(wrongState(item.status, request.id));
      }
      return audited(
        request,
        reply,
        {
          action: 'announcement.withdraw',
          target: { type: 'announcement', id: item.id, label: item.title },
          reason: request.body.reason,
        },
        () => {
          item.status = 'withdrawn';
          item.withdrawnBy = request.staff!.name;
          return item;
        },
      );
    },
  );

  app.get(
    '/admin/v1/insights',
    {
      config: { access: { staff: 'insights.read' } },
      schema: {
        operationId: 'adminGetInsights',
        tags: ['admin'],
        summary: `Totals only. Counts from 1 to ${INSIGHT_SMALL_COUNT - 1} are withheld. No personal records.`,
        response: withErrorResponses({ 200: insightsSchema }),
      },
    },
    async () =>
      demo
        ? demoInsights(now())
        : { period: 'Last 30 days', groups: [], generatedAt: now().toISOString(), demo: false },
  );

  app.get(
    '/admin/v1/system',
    {
      config: { access: { staff: 'system.read' } },
      schema: {
        operationId: 'adminGetSystemStatus',
        tags: ['admin'],
        summary: 'Live status of this API and its database, and which modes are switched on.',
        response: withErrorResponses({ 200: systemStatusSchema }),
      },
    },
    async (request) => {
      const database = await options.pingDatabase().then(
        () => true,
        (error: unknown) => {
          request.log.warn({ err: error }, 'admin system status: database check failed');
          return false;
        },
      );
      return {
        environment: options.environment,
        apiVersion: options.apiVersion,
        checks: [
          { name: 'API', ok: true, note: 'Answering requests.' },
          {
            name: 'Database',
            ok: database,
            note: database ? 'Reachable.' : 'Not reachable. Decisions cannot be saved.',
          },
          {
            name: 'Demonstration content',
            ok: !demo,
            note: demo
              ? 'On: screens show invented data. Must be off before real members.'
              : 'Off.',
          },
          {
            name: 'Staff sign-in',
            ok: options.adminPreview === 'off',
            note:
              options.adminPreview === 'on'
                ? 'Preview mode: no real staff sign-in. Local and test only.'
                : 'Preview mode is off. Staff sign-in is not built, so every admin route is refused.',
          },
        ],
        checkedAt: now().toISOString(),
      };
    },
  );

  app.get(
    '/admin/v1/staff',
    {
      config: { access: { staff: 'staff.manage' } },
      schema: {
        operationId: 'adminListStaff',
        tags: ['admin'],
        summary: 'Agency staff and the role each holds. Read-only until staff sign-in exists.',
        response: withErrorResponses({ 200: staffDirectorySchema }),
      },
    },
    async () => (demo ? demoStaffDirectory(now()) : { members: [], demo: false }),
  );

  app.get(
    '/admin/v1/settings',
    {
      config: { access: { staff: 'settings.manage' } },
      schema: {
        operationId: 'adminGetSettings',
        tags: ['admin'],
        summary:
          'Platform settings as they are now. Read-only: each is set in code or by the environment.',
        response: withErrorResponses({ 200: platformSettingsSchema }),
      },
    },
    async () => {
      const hours = (label: string, value: number) => ({
        label,
        value: `${value} hours`,
        source: 'code' as const,
      });
      const mode = (label: string, on: boolean) => ({
        label,
        value: on ? 'On' : 'Off',
        source: 'environment' as const,
      });
      return {
        groups: [
          {
            heading: 'Review targets',
            settings: [
              hours('Organization verification', VERIFICATION_TARGET_HOURS),
              hours('Listing approval', LISTING_REVIEW_TARGET_HOURS),
              hours('Reports', REPORT_REVIEW_TARGET_HOURS),
              hours('Flagged submissions', SUBMISSION_FLAG_TARGET_HOURS),
              hours('Rights complaints', RIGHTS_COMPLAINT_TARGET_HOURS),
              hours('Flagged profiles', staffQueues.profiles.targetHours),
              hours('Support requests', staffQueues.support.targetHours),
            ],
          },
          {
            heading: 'Rules',
            settings: [
              {
                label: 'Shortest reason for a staff decision',
                value: `${REASON_MIN_LENGTH} characters`,
                source: 'code' as const,
              },
              {
                label: 'Smallest count shown in Insights',
                value: String(INSIGHT_SMALL_COUNT),
                source: 'code' as const,
              },
            ],
          },
          {
            heading: 'Modes',
            settings: [
              { label: 'Environment', value: options.environment, source: 'environment' as const },
              mode('Demonstration content', demo),
              mode('Staff preview mode', options.adminPreview === 'on'),
            ],
          },
        ],
      };
    },
  );
};
