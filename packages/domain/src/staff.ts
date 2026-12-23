import { z } from 'zod';

/**
 * Agency staff access model. Staff roles are completely separate from member roles,
 * partner seats and investor status: nothing a member account holds can grant an
 * admin permission. The API enforces these on every /admin route; the admin app only
 * uses them to decide what to show.
 */

export const staffRoles = [
  { key: 'owner', label: 'Agency owner', summary: 'Full oversight, staff roles and settings.' },
  {
    key: 'administrator',
    label: 'Administrator',
    summary: 'Runs day-to-day operations across every queue.',
  },
  {
    key: 'verification_officer',
    label: 'Verification officer',
    summary: 'Verifies organizations and reviews listings.',
  },
  {
    key: 'moderator',
    label: 'Moderator',
    summary: 'Handles reports, content and rights complaints.',
  },
  { key: 'support_agent', label: 'Support agent', summary: 'Looks up accounts and helps members.' },
  { key: 'analyst', label: 'Analyst', summary: 'Read-only, aggregated reporting.' },
  { key: 'editor', label: 'Editor', summary: 'Publishes agency news and announcements.' },
] as const;
export type StaffRole = (typeof staffRoles)[number]['key'];
export const staffRoleSchema = z.enum(
  staffRoles.map((role) => role.key) as [StaffRole, ...StaffRole[]],
);

export const staffPermissions = [
  'overview.read',
  'people.read',
  'people.act',
  'profiles.review',
  'organizations.verify',
  'seats.manage',
  'listings.review',
  'submissions.oversee',
  'reports.review',
  'ip.review',
  'appeals.review',
  'partners.review',
  'news.publish',
  'support.handle',
  'security.read',
  'insights.read',
  'system.read',
  'audit.read_own',
  'audit.read_all',
  'staff.manage',
  'settings.manage',
] as const;
export type StaffPermission = (typeof staffPermissions)[number];
export const staffPermissionSchema = z.enum(staffPermissions);

/** Least privilege: each role holds only what its job needs. */
export const rolePermissions: Record<StaffRole, readonly StaffPermission[]> = {
  owner: staffPermissions,
  administrator: staffPermissions.filter(
    (permission) => permission !== 'staff.manage' && permission !== 'settings.manage',
  ),
  verification_officer: [
    'overview.read',
    'organizations.verify',
    'seats.manage',
    'listings.review',
    'partners.review',
    'audit.read_own',
  ],
  moderator: [
    'overview.read',
    'people.read',
    'people.act',
    'profiles.review',
    'listings.review',
    'submissions.oversee',
    'reports.review',
    'ip.review',
    'appeals.review',
    'audit.read_own',
  ],
  support_agent: ['overview.read', 'people.read', 'support.handle', 'audit.read_own'],
  analyst: ['overview.read', 'insights.read', 'system.read'],
  editor: ['overview.read', 'news.publish', 'audit.read_own'],
};

export function staffCan(role: StaffRole, permission: StaffPermission): boolean {
  return rolePermissions[role].includes(permission);
}

/** The admin modules, in navigation order, each gated by one permission. */
export const adminModules = [
  {
    key: 'overview',
    label: 'Overview',
    path: '/',
    permission: 'overview.read',
    group: 'Operations',
  },
  { key: 'people', label: 'People', path: '/people', permission: 'people.read', group: 'Accounts' },
  {
    key: 'profiles',
    label: 'Profile review',
    path: '/profiles',
    permission: 'profiles.review',
    group: 'Accounts',
  },
  {
    key: 'verification',
    label: 'Verification',
    path: '/verification',
    permission: 'organizations.verify',
    group: 'Partners',
  },
  {
    key: 'seats',
    label: 'Seats and subscriptions',
    path: '/seats',
    permission: 'seats.manage',
    group: 'Partners',
  },
  {
    key: 'partner_status',
    label: 'Partner status',
    path: '/partner-status',
    permission: 'partners.review',
    group: 'Partners',
  },
  {
    key: 'listings',
    label: 'Listing approvals',
    path: '/listings',
    permission: 'listings.review',
    group: 'Partners',
  },
  {
    key: 'submissions',
    label: 'Submission oversight',
    path: '/submissions',
    permission: 'submissions.oversee',
    group: 'Trust and safety',
  },
  {
    key: 'reports',
    label: 'Reports and moderation',
    path: '/reports',
    permission: 'reports.review',
    group: 'Trust and safety',
  },
  {
    key: 'ip',
    label: 'Rights complaints',
    path: '/rights',
    permission: 'ip.review',
    group: 'Trust and safety',
  },
  {
    key: 'appeals',
    label: 'Appeals',
    path: '/appeals',
    permission: 'appeals.review',
    group: 'Trust and safety',
  },
  {
    key: 'news',
    label: 'Announcements',
    path: '/announcements',
    permission: 'news.publish',
    group: 'Content',
  },
  {
    key: 'support',
    label: 'Support and incidents',
    path: '/support',
    permission: 'support.handle',
    group: 'Operations',
  },
  {
    key: 'security',
    label: 'Security and audit',
    path: '/audit',
    permission: 'audit.read_own',
    group: 'Governance',
  },
  {
    key: 'insights',
    label: 'Insights',
    path: '/insights',
    permission: 'insights.read',
    group: 'Operations',
  },
  {
    key: 'system',
    label: 'System health',
    path: '/system',
    permission: 'system.read',
    group: 'Operations',
  },
  {
    key: 'staff',
    label: 'Roles and access',
    path: '/staff',
    permission: 'staff.manage',
    group: 'Governance',
  },
  {
    key: 'settings',
    label: 'Settings',
    path: '/settings',
    permission: 'settings.manage',
    group: 'Governance',
  },
] as const satisfies readonly {
  key: string;
  label: string;
  path: string;
  permission: StaffPermission;
  group: string;
}[];
export type AdminModule = (typeof adminModules)[number];

export function modulesFor(permissions: readonly string[]): AdminModule[] {
  return adminModules.filter((module) => permissions.includes(module.permission));
}

/** Preview mode only: the request header that names the staff role to act as. */
export const ADMIN_PREVIEW_ROLE_HEADER = 'x-admin-preview-role';

export const staffIdentitySchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    role: staffRoleSchema,
    permissions: z.array(staffPermissionSchema),
    /** True while identities come from preview mode instead of real staff sign-in. */
    preview: z.boolean(),
  })
  .meta({ id: 'StaffIdentity' });
export type StaffIdentity = z.infer<typeof staffIdentitySchema>;

/** Reasons are mandatory on every decision, long enough to mean something. */
export const REASON_MIN_LENGTH = 10;
export const reasonSchema = z.string().trim().min(REASON_MIN_LENGTH).max(500);

export const auditOutcomeSchema = z.enum(['allowed', 'denied']);

export const auditEntrySchema = z
  .object({
    id: z.uuid(),
    at: z.iso.datetime(),
    actor: z.object({ id: z.string(), name: z.string(), role: z.string() }),
    /** Dotted action name, for example "verification.decide" or "access.denied". */
    action: z.string().min(1),
    target: z.object({ type: z.string(), id: z.string(), label: z.string() }).optional(),
    reason: z.string().optional(),
    outcome: auditOutcomeSchema,
    requestId: z.string(),
    /** Small, non-secret details such as the decision taken. */
    details: z.record(z.string(), z.string()).optional(),
  })
  .meta({ id: 'AuditEntry' });
export type AuditEntry = z.infer<typeof auditEntrySchema>;

export const auditQuerySchema = z.object({
  cursor: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const auditResponseSchema = z
  .object({
    items: z.array(auditEntrySchema),
    nextCursor: z.string().optional(),
    /** "all" for roles that may read everything, "own" when limited to the caller's actions. */
    scope: z.enum(['all', 'own']),
  })
  .meta({ id: 'AuditResponse' });

export const verificationCheckSchema = z.object({
  name: z.string(),
  result: z.enum(['pass', 'warn', 'fail']),
  note: z.string(),
});

export const verificationStatusSchema = z.enum(['pending', 'approved', 'denied']);

export const verificationCaseSchema = z
  .object({
    id: z.string(),
    organization: z.object({
      id: z.string(),
      name: z.string(),
      kind: z.string(),
      location: z.string(),
    }),
    submittedAt: z.iso.datetime(),
    status: verificationStatusSchema,
    checks: z.array(verificationCheckSchema),
    decidedBy: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'VerificationCase' });
export type VerificationCase = z.infer<typeof verificationCaseSchema>;

export const verificationListSchema = z
  .object({ items: z.array(verificationCaseSchema), targetHours: z.number(), demo: z.boolean() })
  .meta({ id: 'VerificationList' });

export const verificationDecisionSchema = z
  .object({ decision: z.enum(['approve', 'deny']), reason: reasonSchema })
  .meta({ id: 'VerificationDecision' });

export const adminOverviewSchema = z
  .object({
    queues: z.array(
      z.object({
        module: z.string(),
        label: z.string(),
        waiting: z.number().int().nonnegative(),
        oldestHours: z.number().nonnegative(),
        targetHours: z.number().positive(),
      }),
    ),
    demo: z.boolean(),
  })
  .meta({ id: 'AdminOverview' });
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

/** "2d 4h", "6h", "under 1h": how long something has waited. */
export function formatWaiting(hours: number): string {
  if (hours < 1) return 'under 1h';
  const days = Math.floor(hours / 24);
  const rest = Math.floor(hours % 24);
  return days > 0 ? `${days}d ${rest}h` : `${rest}h`;
}
