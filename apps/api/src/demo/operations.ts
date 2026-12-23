// SYNTHETIC DEMONSTRATION CONTENT for the admin app: invented flagged profiles, support
// requests, announcements, staff and activity figures.
import {
  withholdSmall,
  type AdminInsights,
  type Announcement,
  type StaffCase,
  type StaffDirectory,
  type StaffRole,
} from '@film/domain';

const hoursBefore = (now: Date, hours: number) =>
  new Date(now.getTime() - hours * 3_600_000).toISOString();

type DemoCase = Omit<StaffCase, 'openedAt' | 'status' | 'synthetic'> & { hoursAgo: number };
const cases = (items: readonly DemoCase[], now: Date): StaffCase[] =>
  items.map(({ hoursAgo, ...item }) => ({
    ...item,
    facts: item.facts.map((fact) => ({ ...fact })),
    sections: item.sections.map((section) => ({ ...section })),
    status: 'open',
    openedAt: hoursBefore(now, hoursAgo),
    synthetic: true,
  }));

const PROFILES: readonly DemoCase[] = [
  {
    id: 'pr-victor-credits',
    hoursAgo: 52,
    title: 'Victor Hale',
    subtitle: 'Director of photography · Leeds',
    facts: [
      { label: 'Flagged for', value: 'Credits that could not be confirmed' },
      { label: 'Flagged by', value: 'Automatic check' },
    ],
    sections: [
      {
        heading: 'What the public profile says',
        text: 'Lists three feature credits as director of photography between 2023 and 2025.',
      },
      {
        heading: 'Why it was flagged',
        text: 'None of the three productions could be matched to a public record, and one title belongs to a film with a different credited crew.',
      },
    ],
  },
  {
    id: 'pr-teodora-headline',
    hoursAgo: 20,
    title: 'Teodora Lind',
    subtitle: 'Film critic and programmer · Edinburgh',
    facts: [
      { label: 'Flagged for', value: 'Headline reads as an advertisement' },
      { label: 'Flagged by', value: '2 members' },
    ],
    sections: [
      {
        heading: 'What the public profile says',
        text: 'Headline: "Paid reviews for your festival submission, guaranteed coverage".',
      },
      {
        heading: 'Why it was flagged',
        text: 'Members reported that the headline offers paid coverage, which the community rules do not allow in a profile headline.',
      },
    ],
  },
  {
    id: 'pr-jordan-photo',
    hoursAgo: 6,
    title: 'Jordan Mensah',
    subtitle: 'Actor and comedian · London',
    facts: [
      { label: 'Flagged for', value: 'Profile photo may show someone else' },
      { label: 'Flagged by', value: 'Automatic check' },
    ],
    sections: [
      {
        heading: 'What the public profile says',
        text: 'A new profile photo was added yesterday. The earlier photo was removed.',
      },
      {
        heading: 'Why it was flagged',
        text: 'The new photo closely matches a published press photo of a well-known performer.',
      },
    ],
  },
];

const SUPPORT: readonly DemoCase[] = [
  {
    id: 'sr-cannot-withdraw',
    hoursAgo: 27,
    title: 'Cannot withdraw a submission',
    subtitle: 'From Priya Shah · Submissions',
    facts: [
      { label: 'About', value: 'Submission to "Regional stories: open call"' },
      { label: 'Asked', value: 'Twice' },
    ],
    sections: [
      {
        heading: 'What they wrote',
        text: 'I withdrew my script two days ago but the studio says they can still open it. Please make sure they cannot.',
      },
    ],
  },
  {
    id: 'sr-wrong-discipline',
    hoursAgo: 8,
    title: 'Profile shows the wrong main discipline',
    subtitle: 'From Diego Ruiz · Profile',
    facts: [
      { label: 'About', value: 'Public profile' },
      { label: 'Asked', value: 'Once' },
    ],
    sections: [
      {
        heading: 'What they wrote',
        text: 'Discover lists me as a sound designer first. I set composer as my main discipline and it has not changed.',
      },
    ],
  },
  {
    id: 'sr-seat-invite',
    hoursAgo: 3,
    title: 'Team invitation never arrived',
    subtitle: 'From Ruth Adeyemi, Harbor Lane Casting · Organization',
    facts: [
      { label: 'About', value: 'A Recruiter seat invitation' },
      { label: 'Asked', value: 'Once' },
    ],
    sections: [
      {
        heading: 'What they wrote',
        text: 'We invited a new recruiter on Monday. She has not received anything and the seat still shows as invited.',
      },
    ],
  },
];

/**
 * Appeals against staff decisions. Each names who made the original decision (a preview
 * staff member), so the rule that someone else decides can be seen working.
 */
const APPEALS: readonly DemoCase[] = [
  {
    id: 'ap-listing-rejected',
    hoursAgo: 80,
    title: 'Harbor Lane Casting: listing rejected',
    subtitle: 'Appeal by the organization’s Owner seat',
    originalDecisionBy: 'Mei Tanaka',
    originalDeciderId: 'preview-moderator',
    facts: [
      { label: 'Original decision', value: 'Listing rejected' },
      { label: 'Decided by', value: 'Mei Tanaka, moderator' },
      { label: 'Reason given', value: 'The pay was described as “exposure”.' },
    ],
    sections: [
      {
        heading: 'What the appeal says',
        text: 'The listing has been corrected to state a day rate, and the organization asks for it to be reviewed again.',
      },
      {
        heading: 'What has changed since',
        text: 'The draft now states a paid day rate and removes the word “exposure”.',
      },
    ],
  },
  {
    id: 'ap-profile-hidden',
    hoursAgo: 30,
    title: 'Victor Hale: profile hidden from Discover',
    subtitle: 'Appeal by the member',
    originalDecisionBy: 'Sana Iqbal',
    originalDeciderId: 'preview-administrator',
    facts: [
      { label: 'Original decision', value: 'Hidden from Discover' },
      { label: 'Decided by', value: 'Sana Iqbal, administrator' },
      { label: 'Reason given', value: 'Three credits could not be confirmed.' },
    ],
    sections: [
      {
        heading: 'What the appeal says',
        text: 'The member says two of the productions were released under different titles and has named them.',
      },
      {
        heading: 'What has changed since',
        text: 'Two of the three credits now match a public record under the titles given. One still does not.',
      },
    ],
  },
  {
    id: 'ap-verification-denied',
    hoursAgo: 12,
    title: 'Ridgeway Films: verification denied',
    subtitle: 'Appeal by the organization’s Owner seat',
    originalDecisionBy: 'Theo Lindqvist',
    originalDeciderId: 'preview-verification_officer',
    facts: [
      { label: 'Original decision', value: 'Verification denied' },
      { label: 'Decided by', value: 'Theo Lindqvist, verification officer' },
      { label: 'Reason given', value: 'The web domain did not match the company record.' },
    ],
    sections: [
      {
        heading: 'What the appeal says',
        text: 'The company changed its trading name this year and says the record has since been updated.',
      },
      {
        heading: 'What has changed since',
        text: 'The public company record now shows the new trading name.',
      },
    ],
  },
];

/** Requests for partner status. No financial details are held or asked for here. */
const PARTNER_STATUS: readonly DemoCase[] = [
  {
    id: 'ps-longshore',
    hoursAgo: 140,
    title: 'Marcus Hale',
    subtitle: 'Longshore Media · Co-production partner',
    facts: [
      { label: 'Acting for', value: 'Longshore Media (verified organization)' },
      { label: 'Wants to hear about', value: 'Returning drama, limited series' },
      { label: 'Automatic checks', value: 'Email domain matches the organization' },
    ],
    sections: [
      {
        heading: 'What they told us',
        text: 'Head of development at a production company that co-produces television drama.',
      },
      {
        heading: 'What staff should confirm',
        text: 'That the person holds a seat at the organization and may act for it.',
      },
    ],
  },
  {
    id: 'ps-atlas',
    hoursAgo: 50,
    title: 'Noor Haddad',
    subtitle: 'Atlas Brand Studio · Sponsor',
    facts: [
      { label: 'Acting for', value: 'Atlas Brand Studio (not yet verified)' },
      { label: 'Wants to hear about', value: 'Series and music video sponsorship' },
      { label: 'Automatic checks', value: 'Organization is still in the verification queue' },
    ],
    sections: [
      {
        heading: 'What they told us',
        text: 'Partnerships lead at an agency that places brands in screen productions.',
      },
      {
        heading: 'What staff should confirm',
        text: 'The organization’s verification should be decided first.',
      },
    ],
  },
  {
    id: 'ps-individual',
    hoursAgo: 6,
    title: 'Elias Brandt',
    subtitle: 'Acting alone · Financing partner',
    facts: [
      { label: 'Acting for', value: 'Themselves' },
      { label: 'Wants to hear about', value: 'Feature films in development' },
      { label: 'Automatic checks', value: 'None available for an individual' },
    ],
    sections: [
      {
        heading: 'What they told us',
        text: 'An individual who has supported two independent features and wants to hear about more.',
      },
      {
        heading: 'What staff should confirm',
        text: 'Whether individuals may be approved at all is undecided. It waits on legal advice.',
      },
    ],
  },
];

export const createDemoAppealCases = (now: Date) => cases(APPEALS, now);
export const createDemoPartnerStatusCases = (now: Date) => cases(PARTNER_STATUS, now);
export const createDemoProfileCases = (now: Date) => cases(PROFILES, now);
export const createDemoSupportCases = (now: Date) => cases(SUPPORT, now);

export function createDemoAnnouncements(now: Date): Announcement[] {
  return [
    {
      id: 'an-safety-guidance',
      title: 'Never pay to audition',
      body: 'No listing on this platform may ask you for money to apply, audition or be considered. If one does, report it from the listing and do not pay. We review every report.',
      audience: 'everyone',
      status: 'published',
      author: 'Joss Abara',
      createdAt: hoursBefore(now, 24 * 9),
      publishedAt: hoursBefore(now, 24 * 8),
      publishedBy: 'Joss Abara',
      synthetic: true,
    },
    {
      id: 'an-verification-times',
      title: 'Verification is taking a little longer this week',
      body: 'Organization verification is currently taking up to four working days. You can keep preparing listings as drafts while you wait.',
      audience: 'partners',
      status: 'published',
      author: 'Joss Abara',
      createdAt: hoursBefore(now, 50),
      publishedAt: hoursBefore(now, 46),
      publishedBy: 'Sana Iqbal',
      synthetic: true,
    },
    {
      id: 'an-portfolio-tips',
      title: 'Five ways to make your portfolio easier to review',
      body: 'Lead with your strongest piece, say what your role was on each project, keep reels under three minutes, add credits a reviewer can check, and choose who can see each item.',
      audience: 'creators',
      status: 'draft',
      author: 'Joss Abara',
      createdAt: hoursBefore(now, 5),
      synthetic: true,
    },
  ];
}

const STAFF: readonly {
  id: string;
  name: string;
  role: StaffRole;
  twoFactor: boolean;
  hoursAgo: number;
}[] = [
  { id: 'staff-riley', name: 'Riley Morgan', role: 'owner', twoFactor: true, hoursAgo: 2 },
  { id: 'staff-sana', name: 'Sana Iqbal', role: 'administrator', twoFactor: true, hoursAgo: 1 },
  {
    id: 'staff-theo',
    name: 'Theo Lindqvist',
    role: 'verification_officer',
    twoFactor: true,
    hoursAgo: 5,
  },
  { id: 'staff-mei', name: 'Mei Tanaka', role: 'moderator', twoFactor: true, hoursAgo: 1 },
  { id: 'staff-omar', name: 'Omar Haddad', role: 'moderator', twoFactor: false, hoursAgo: 70 },
  { id: 'staff-callum', name: 'Callum Reid', role: 'support_agent', twoFactor: true, hoursAgo: 3 },
  { id: 'staff-ines', name: 'Ines Duarte', role: 'analyst', twoFactor: true, hoursAgo: 26 },
  { id: 'staff-joss', name: 'Joss Abara', role: 'editor', twoFactor: true, hoursAgo: 5 },
];

export function demoStaffDirectory(now: Date): StaffDirectory {
  return {
    members: STAFF.map(({ hoursAgo, ...member }) => ({
      ...member,
      lastActiveAt: hoursBefore(now, hoursAgo),
    })),
    demo: true,
  };
}

/** Invented totals. Small counts are withheld exactly as real ones would be. */
export function demoInsights(now: Date): AdminInsights {
  const figure = (label: string, count: number) => ({ label, value: withholdSmall(count) });
  return {
    period: 'Last 30 days',
    groups: [
      {
        heading: 'Members',
        figures: [
          figure('New members', 412),
          figure('Members who completed a profile', 268),
          figure('Members with a public portfolio item', 193),
        ],
      },
      {
        heading: 'Opportunities',
        figures: [
          figure('Listings published', 57),
          figure('Applications sent', 1384),
          figure('Listings rejected by the agency', 3),
        ],
      },
      {
        heading: 'Partners',
        figures: [
          figure('Organizations verified', 9),
          figure('Organizations denied verification', 2),
          figure('Seats in use', 71),
        ],
      },
      {
        heading: 'Trust and safety',
        figures: [
          figure('Reports received', 46),
          figure('Items removed', 12),
          figure('Accounts suspended', 1),
          figure('Rights complaints', 0),
        ],
      },
    ],
    generatedAt: now.toISOString(),
    demo: true,
  };
}
