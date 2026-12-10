// SYNTHETIC DEMONSTRATION CONTENT for the admin app. Invented organizations and counts.
import type { AdminOverview, StaffPermission, VerificationCase } from '@film/domain';

type DemoCase = Omit<VerificationCase, 'submittedAt' | 'synthetic'> & { hoursAgo: number };

const DEMO_CASES: readonly DemoCase[] = [
  {
    id: 'vc-northlight',
    hoursAgo: 52,
    status: 'pending',
    organization: {
      id: 'org-northlight',
      name: 'Northlight Pictures',
      kind: 'Studio',
      location: 'Manchester',
    },
    checks: [
      {
        name: 'Company record',
        result: 'pass',
        note: 'Active company; directors match the applicant.',
      },
      {
        name: 'Email domain',
        result: 'pass',
        note: 'Applicant email matches the company website domain.',
      },
      { name: 'Credits', result: 'warn', note: 'Two of three listed credits could be confirmed.' },
    ],
  },
  {
    id: 'vc-bluecoat',
    hoursAgo: 26,
    status: 'pending',
    organization: {
      id: 'org-bluecoat',
      name: 'Bluecoat Talent',
      kind: 'Talent agency',
      location: 'Glasgow',
    },
    checks: [
      { name: 'Company record', result: 'pass', note: 'Active company.' },
      { name: 'Email domain', result: 'fail', note: 'Applicant used a personal email address.' },
    ],
  },
  {
    id: 'vc-ridgeway',
    hoursAgo: 6,
    status: 'pending',
    organization: {
      id: 'org-ridgeway',
      name: 'Ridgeway Sound',
      kind: 'Music label',
      location: 'Bristol',
    },
    checks: [
      { name: 'Company record', result: 'pass', note: 'Active company.' },
      { name: 'Email domain', result: 'pass', note: 'Domain matches.' },
      { name: 'Credits', result: 'pass', note: 'Catalogue confirmed.' },
    ],
  },
  {
    id: 'vc-asante',
    hoursAgo: 3,
    status: 'pending',
    organization: {
      id: 'org-asante-films',
      name: 'Asante Films',
      kind: 'Production company',
      location: 'Birmingham',
    },
    checks: [
      { name: 'Company record', result: 'warn', note: 'Registered eight weeks ago.' },
      { name: 'Email domain', result: 'pass', note: 'Domain matches.' },
    ],
  },
];

export const VERIFICATION_TARGET_HOURS = 48;

/** A fresh, mutable copy of the demo queue for one API instance. Oldest first. */
export function createDemoVerificationCases(now: Date): VerificationCase[] {
  return DEMO_CASES.map(({ hoursAgo, ...item }) => ({
    ...item,
    checks: item.checks.map((check) => ({ ...check })),
    submittedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
    synthetic: true,
  }));
}

const DEMO_QUEUES: readonly (AdminOverview['queues'][number] & { permission: StaffPermission })[] =
  [
    {
      module: 'listings',
      label: 'Listings awaiting approval',
      waiting: 15,
      oldestHours: 20,
      targetHours: 24,
      permission: 'listings.review',
    },
    {
      module: 'reports',
      label: 'Reports to review',
      waiting: 9,
      oldestHours: 5,
      targetHours: 12,
      permission: 'reports.review',
    },
    {
      module: 'ip',
      label: 'Rights complaints',
      waiting: 2,
      oldestHours: 30,
      targetHours: 72,
      permission: 'ip.review',
    },
    {
      module: 'support',
      label: 'Support requests',
      waiting: 11,
      oldestHours: 9,
      targetHours: 24,
      permission: 'support.handle',
    },
    {
      module: 'profiles',
      label: 'Profiles flagged for review',
      waiting: 4,
      oldestHours: 14,
      targetHours: 48,
      permission: 'profiles.review',
    },
  ];

/** Queue counts the role is allowed to see. The verification row reflects the live demo queue. */
export function demoQueues(
  permissions: readonly string[],
  cases: readonly VerificationCase[],
  now: Date,
): AdminOverview['queues'] {
  const pending = cases.filter((item) => item.status === 'pending');
  const oldest = pending.reduce(
    (max, item) => Math.max(max, (now.getTime() - Date.parse(item.submittedAt)) / 3_600_000),
    0,
  );
  const verification = {
    module: 'verification',
    label: 'Organizations awaiting verification',
    waiting: pending.length,
    oldestHours: Math.round(oldest),
    targetHours: VERIFICATION_TARGET_HOURS,
    permission: 'organizations.verify' as StaffPermission,
  };
  return [verification, ...DEMO_QUEUES]
    .filter((queue) => permissions.includes(queue.permission))
    .map(({ permission: _permission, ...queue }) => queue);
}
