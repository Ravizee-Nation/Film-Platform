// SYNTHETIC DEMONSTRATION CONTENT for the admin app. Invented organizations and counts.
import {
  LISTING_REVIEW_TARGET_HOURS,
  REPORT_REVIEW_TARGET_HOURS,
  RIGHTS_COMPLAINT_TARGET_HOURS,
  SUBMISSION_FLAG_TARGET_HOURS,
  opportunityKindLabel,
  staffQueues,
  type AdminOverview,
  type ContentReport,
  type ListingReviewCase,
  type OpportunityKind,
  type RightsComplaint,
  type StaffCase,
  type StaffPermission,
  type SubmissionFlag,
  type VerificationCase,
} from '@film/domain';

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

type DemoListingCase = Omit<
  ListingReviewCase,
  'submittedAt' | 'synthetic' | 'status' | 'listing' | 'organization'
> & {
  hoursAgo: number;
  listing: Omit<ListingReviewCase['listing'], 'kind'> & { kind: OpportunityKind };
  organization: { id: string; name: string; verified: boolean };
};

const DEMO_LISTING_CASES: readonly DemoListingCase[] = [
  {
    id: 'lr-foundry-masterclass',
    hoursAgo: 31,
    listing: {
      id: 'lst-foundry-masterclass',
      title: 'Screenwriting masterclass: six evening sessions',
      kind: 'programme',
      location: 'Leeds',
      pay: 'Applicants pay a £45 registration fee',
      summary:
        'Six evening sessions on structure and rewriting for writers with a finished first draft. Twelve places.',
    },
    organization: { id: 'org-story-foundry', name: 'Story Foundry Lab', verified: true },
    submittedBy: 'Imani Clarke',
    checks: [
      { name: 'Fees', result: 'fail', note: 'The listing asks applicants to pay to apply.' },
      { name: 'Dates and location', result: 'pass', note: 'Dates and a venue are given.' },
      { name: 'Wording', result: 'pass', note: 'No flagged terms.' },
    ],
  },
  {
    id: 'lr-harbor-market-scene',
    hoursAgo: 20,
    listing: {
      id: 'lst-harbor-market-scene',
      title: 'Background artists for a market scene',
      kind: 'casting_call',
      location: 'Liverpool',
      pay: '£110 per day',
      summary:
        'Forty background artists for two shoot days at an outdoor market. All ages over 18; no experience needed.',
    },
    organization: { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true },
    submittedBy: 'Ben Foster',
    checks: [
      { name: 'Pay', result: 'pass', note: 'A day rate is stated.' },
      { name: 'Dates and location', result: 'pass', note: 'Two dates and a location are given.' },
      { name: 'Wording', result: 'pass', note: 'No flagged terms.' },
    ],
  },
  {
    id: 'lr-harbor-short-film',
    hoursAgo: 9,
    listing: {
      id: 'lst-harbor-short-film',
      title: 'Two leads for a graduate short film',
      kind: 'casting_call',
      location: 'Liverpool',
      pay: 'Unpaid; travel and meals covered',
      summary:
        'Two lead roles, playing ages 20 to 30, for a four-day graduate film shoot in March. Self-tape first round.',
    },
    organization: { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true },
    submittedBy: 'Ben Foster',
    checks: [
      { name: 'Pay', result: 'warn', note: 'Unpaid work. The listing says so clearly.' },
      { name: 'Dates and location', result: 'pass', note: 'Dates and a location are given.' },
      { name: 'Wording', result: 'pass', note: 'No flagged terms.' },
    ],
  },
  {
    id: 'lr-asante-sound',
    hoursAgo: 4,
    listing: {
      id: 'lst-asante-sound',
      title: 'Sound recordist for a two-day documentary shoot',
      kind: 'crew_job',
      location: 'Birmingham',
      pay: '£220 per day',
      summary: 'Location sound for interviews and street scenes. Own kit preferred.',
    },
    organization: { id: 'org-asante-films', name: 'Asante Films', verified: false },
    submittedBy: 'Kofi Asante',
    checks: [
      {
        name: 'Organization',
        result: 'fail',
        note: 'Not verified. Unverified organizations may only ask for collaborators.',
      },
      { name: 'Pay', result: 'pass', note: 'A day rate is stated.' },
    ],
  },
];

/** A fresh, mutable copy of the demo listing queue for one API instance. */
export function createDemoListingCases(now: Date): ListingReviewCase[] {
  return DEMO_LISTING_CASES.map(({ hoursAgo, listing, ...item }) => ({
    ...item,
    listing: { ...listing, kind: opportunityKindLabel(listing.kind) },
    organization: { ...item.organization },
    checks: item.checks.map((check) => ({ ...check })),
    status: 'pending' as const,
    submittedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
    synthetic: true,
  }));
}

type DemoReport = Omit<ContentReport, 'firstReportedAt' | 'synthetic' | 'status'> & {
  hoursAgo: number;
};

// Reported authors are invented for this queue only; none is a profile in Discover.
const DEMO_REPORTS: readonly DemoReport[] = [
  {
    id: 'rp-fee-casting',
    hoursAgo: 14,
    category: 'scam',
    reportCount: 6,
    reporterNote: 'Asks for a payment before any audition. Several people were sent the same text.',
    subject: {
      type: 'post',
      id: 'post-reported-fee',
      label: 'Post by Callum Reyes',
      author: 'Callum Reyes',
      excerpt:
        'Guaranteed speaking roles in a feature shooting this spring. Send £60 to hold your audition slot, places are going fast.',
    },
  },
  {
    id: 'rp-message-pressure',
    hoursAgo: 7,
    category: 'unsafe',
    reportCount: 1,
    reporterNote: 'Asked me to meet alone at a private address for a "test shoot".',
    subject: {
      type: 'message',
      id: 'msg-reported-test-shoot',
      label: 'Message from Victor Hale',
      author: 'Victor Hale',
      excerpt:
        'No need to bring anyone. Come to my flat on Saturday evening and we will do the test shoot there.',
    },
  },
  {
    id: 'rp-profile-impersonation',
    hoursAgo: 5,
    category: 'impersonation',
    reportCount: 2,
    reporterNote: 'This profile uses the name and credits of a casting director who is not on it.',
    subject: {
      type: 'profile',
      id: 'profile-reported-casting',
      label: 'Profile of "M. Oyelaran Casting"',
      author: 'M. Oyelaran Casting',
      excerpt: 'Casting director. Credits include three network dramas. Message me directly.',
    },
  },
  {
    id: 'rp-listing-spam',
    hoursAgo: 3,
    category: 'spam',
    reportCount: 3,
    reporterNote: 'The same listing has been posted many times with small changes.',
    subject: {
      type: 'listing',
      id: 'listing-reported-repeat',
      label: 'Listing by Brightway Extras',
      author: 'Brightway Extras',
      excerpt: 'Extras wanted, all cities, all ages, start tomorrow. Apply now, apply now.',
    },
  },
  {
    id: 'rp-post-disagreement',
    hoursAgo: 1,
    category: 'harassment',
    reportCount: 1,
    reporterNote: 'I think this review of my short film is unfair.',
    subject: {
      type: 'post',
      id: 'post-reported-review',
      label: 'Post by Teodora Lind',
      author: 'Teodora Lind',
      excerpt:
        'Saw the short at the weekend screening. The sound mix let it down for me, but the lead performance is worth the ticket.',
    },
  },
];

/** A fresh, mutable copy of the demo reports queue for one API instance. */
export function createDemoReports(now: Date): ContentReport[] {
  return DEMO_REPORTS.map(({ hoursAgo, ...item }) => ({
    ...item,
    subject: { ...item.subject },
    status: 'open' as const,
    firstReportedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
    synthetic: true,
  }));
}

type Queue = AdminOverview['queues'][number] & { permission: StaffPermission };

function liveQueue(
  queue: Pick<Queue, 'module' | 'label' | 'targetHours' | 'permission'>,
  waitingSince: readonly string[],
  now: Date,
): Queue {
  const oldest = waitingSince.reduce(
    (max, since) => Math.max(max, (now.getTime() - Date.parse(since)) / 3_600_000),
    0,
  );
  return { ...queue, waiting: waitingSince.length, oldestHours: Math.round(oldest) };
}

/**
 * Queue counts the role is allowed to see. Verification, listings, reports and submissions reflect
 * the live demo queues; every queue is counted live.
 */
export function demoQueues(
  permissions: readonly string[],
  live: {
    cases: readonly VerificationCase[];
    listings: readonly ListingReviewCase[];
    reports: readonly ContentReport[];
    flags: readonly SubmissionFlag[];
    complaints: readonly RightsComplaint[];
    profiles: readonly StaffCase[];
    support: readonly StaffCase[];
    appeals: readonly StaffCase[];
    partnerStatus: readonly StaffCase[];
  },
  now: Date,
): AdminOverview['queues'] {
  return [
    liveQueue(
      {
        module: 'verification',
        label: 'Organizations awaiting verification',
        targetHours: VERIFICATION_TARGET_HOURS,
        permission: 'organizations.verify',
      },
      live.cases.filter((item) => item.status === 'pending').map((item) => item.submittedAt),
      now,
    ),
    liveQueue(
      {
        module: 'listings',
        label: 'Listings awaiting approval',
        targetHours: LISTING_REVIEW_TARGET_HOURS,
        permission: 'listings.review',
      },
      live.listings.filter((item) => item.status === 'pending').map((item) => item.submittedAt),
      now,
    ),
    liveQueue(
      {
        module: 'reports',
        label: 'Reports to review',
        targetHours: REPORT_REVIEW_TARGET_HOURS,
        permission: 'reports.review',
      },
      live.reports.filter((item) => item.status === 'open').map((item) => item.firstReportedAt),
      now,
    ),
    liveQueue(
      {
        module: 'submissions',
        label: 'Submissions flagged',
        targetHours: SUBMISSION_FLAG_TARGET_HOURS,
        permission: 'submissions.oversee',
      },
      live.flags.filter((item) => item.status === 'open').map((item) => item.raisedAt),
      now,
    ),
    liveQueue(
      {
        module: 'ip',
        label: 'Rights complaints',
        targetHours: RIGHTS_COMPLAINT_TARGET_HOURS,
        permission: 'ip.review',
      },
      live.complaints.filter((item) => item.status === 'open').map((item) => item.receivedAt),
      now,
    ),
    liveQueue(
      {
        module: 'support',
        label: 'Support requests',
        targetHours: staffQueues.support.targetHours,
        permission: staffQueues.support.permission,
      },
      live.support.filter((item) => item.status === 'open').map((item) => item.openedAt),
      now,
    ),
    liveQueue(
      {
        module: 'profiles',
        label: 'Profiles flagged for review',
        targetHours: staffQueues.profiles.targetHours,
        permission: staffQueues.profiles.permission,
      },
      live.profiles.filter((item) => item.status === 'open').map((item) => item.openedAt),
      now,
    ),
    liveQueue(
      {
        module: 'appeals',
        label: 'Appeals',
        targetHours: staffQueues.appeals.targetHours,
        permission: staffQueues.appeals.permission,
      },
      live.appeals.filter((item) => item.status === 'open').map((item) => item.openedAt),
      now,
    ),
    liveQueue(
      {
        module: 'partner_status',
        label: 'Partner status requests',
        targetHours: staffQueues.partner_status.targetHours,
        permission: staffQueues.partner_status.permission,
      },
      live.partnerStatus.filter((item) => item.status === 'open').map((item) => item.openedAt),
      now,
    ),
  ]
    .filter((queue) => permissions.includes(queue.permission))
    .map(({ permission: _permission, ...queue }) => queue);
}
