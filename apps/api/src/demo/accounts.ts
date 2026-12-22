// SYNTHETIC DEMONSTRATION CONTENT for the admin app: invented member accounts and
// invented flags on invented submissions. Addresses use the reserved example.test domain.
import {
  workKindLabel,
  type AccountStatus,
  type MemberAccountDetail,
  type SubmissionFlag,
  type SubmissionFlagKind,
  type WorkKind,
} from '@film/domain';
import { DEMO_PEOPLE } from './directory';

const DAY = 24;

/** The stored record: the full address stays on the server and is only ever sent masked. */
export type DemoAccount = Omit<MemberAccountDetail, 'email'> & { fullEmail: string };

type Extra = {
  status?: AccountStatus;
  openReports?: number;
  organizations?: string[];
  joinedDaysAgo: number;
  history?: { hoursAgo: number; action: 'restrict' | 'suspend' | 'reinstate'; reason: string }[];
};

const fromDirectory: Record<string, Extra> = {
  'mem-amara': { joinedDaysAgo: 210 },
  'mem-diego': { joinedDaysAgo: 180 },
  'mem-lena': { joinedDaysAgo: 164 },
  'mem-kofi': { joinedDaysAgo: 150, organizations: ['Asante Films (Owner)'] },
  'mem-priya': { joinedDaysAgo: 121 },
  'mem-nadia': { joinedDaysAgo: 96 },
  'mem-jordan': { joinedDaysAgo: 58 },
};

// Accounts that exist only in the admin samples. None is a profile in Discover.
const adminOnly: (Extra & { id: string; name: string; headline: string; location: string })[] = [
  {
    id: 'mem-callum-reyes',
    name: 'Callum Reyes',
    headline: 'Casting',
    location: 'Manchester',
    joinedDaysAgo: 12,
    status: 'restricted',
    openReports: 6,
    history: [
      {
        hoursAgo: 3 * DAY,
        action: 'restrict',
        reason:
          'Posts asked applicants to pay for audition slots. Restricted while reports are reviewed.',
      },
    ],
  },
  {
    id: 'mem-victor-hale',
    name: 'Victor Hale',
    headline: 'Photographer',
    location: 'Leeds',
    joinedDaysAgo: 20,
    openReports: 1,
  },
  {
    id: 'mem-brightway',
    name: 'Brightway Extras',
    headline: 'Extras agency',
    location: 'Online',
    joinedDaysAgo: 9,
    status: 'suspended',
    openReports: 3,
    history: [
      {
        hoursAgo: 2 * DAY,
        action: 'restrict',
        reason: 'The same listing was posted many times after a warning.',
      },
      {
        hoursAgo: 30,
        action: 'suspend',
        reason: 'Posting continued from a second listing while restricted.',
      },
    ],
  },
  {
    id: 'mem-teodora-lind',
    name: 'Teodora Lind',
    headline: 'Film critic and programmer',
    location: 'Edinburgh',
    joinedDaysAgo: 300,
    openReports: 1,
  },
];

const hoursBefore = (now: Date, hours: number) =>
  new Date(now.getTime() - hours * 3_600_000).toISOString();

/** A fresh, mutable copy of the demo accounts for one API instance, by name. */
export function createDemoAccounts(now: Date): DemoAccount[] {
  const build = (
    base: { id: string; name: string; headline: string; location: string },
    extra: Extra,
  ): DemoAccount => ({
    id: base.id,
    name: base.name,
    fullEmail: `${base.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.test`,
    headline: base.headline,
    location: base.location,
    joinedAt: hoursBefore(now, extra.joinedDaysAgo * DAY),
    status: extra.status ?? 'active',
    openReports: extra.openReports ?? 0,
    organizations: extra.organizations ?? [],
    history: [
      ...(extra.history ?? [])
        .map((event) => ({
          at: hoursBefore(now, event.hoursAgo),
          action: event.action,
          by: 'Mei Tanaka',
          reason: event.reason,
        }))
        .sort((a, b) => b.at.localeCompare(a.at)),
      { at: hoursBefore(now, extra.joinedDaysAgo * DAY), action: 'joined' as const, by: base.name },
    ],
    synthetic: true,
  });
  return [
    ...DEMO_PEOPLE.filter((person) => fromDirectory[person.id]).map((person) =>
      build(person, fromDirectory[person.id]!),
    ),
    ...adminOnly.map((account) => build(account, account)),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

type DemoFlag = {
  id: string;
  kind: SubmissionFlagKind;
  note: string;
  hoursAgo: number;
  submission: Omit<SubmissionFlag['submission'], 'sentAt' | 'workType'> & {
    sentDaysAgo: number;
    workType: WorkKind;
  };
};

const DEMO_FLAGS: readonly DemoFlag[] = [
  {
    id: 'sf-salt-road-withdrawn',
    kind: 'access_after_withdrawal',
    hoursAgo: 28,
    note: 'Withdrawn by the creator two days ago. Three seat holders can still open it.',
    submission: {
      id: 'sub-salt-road',
      title: 'The Salt Road',
      workType: 'screenplay',
      creator: 'Priya Shah',
      recipient: 'Northlight Pictures',
      listing: 'Regional stories: open call for feature scripts',
      sentDaysAgo: 34,
      seatsWithAccess: 3,
    },
  },
  {
    id: 'sf-night-bus-complaint',
    kind: 'creator_complaint',
    hoursAgo: 11,
    note: 'The creator says a producer outside the organization quoted scenes back to them.',
    submission: {
      id: 'sub-night-bus',
      title: 'Night Bus',
      workType: 'treatment',
      creator: 'Jordan Mensah',
      recipient: 'Bluecoat Talent',
      listing: 'Short film ideas for a new slate',
      sentDaysAgo: 19,
      seatsWithAccess: 2,
    },
  },
  {
    id: 'sf-low-tide-held',
    kind: 'held_too_long',
    hoursAgo: 6,
    note: 'The listing closed 140 days ago. No decision was recorded and access is still open.',
    submission: {
      id: 'sub-low-tide',
      title: 'Low Tide (theme and two cues)',
      workType: 'music',
      creator: 'Diego Ruiz',
      recipient: 'Ridgeway Sound',
      listing: 'Composers for a coastal documentary',
      sentDaysAgo: 171,
      seatsWithAccess: 4,
    },
  },
];

/** A fresh, mutable copy of the demo submission flags for one API instance. */
export function createDemoSubmissionFlags(now: Date): SubmissionFlag[] {
  return DEMO_FLAGS.map(
    ({ hoursAgo, submission: { sentDaysAgo, workType, ...submission }, ...flag }) => ({
      ...flag,
      submission: {
        ...submission,
        workType: workKindLabel(workType),
        sentAt: hoursBefore(now, sentDaysAgo * DAY),
      },
      raisedAt: hoursBefore(now, hoursAgo),
      status: 'open' as const,
      synthetic: true,
    }),
  );
}
