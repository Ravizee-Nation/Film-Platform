// SYNTHETIC DEMONSTRATION CONTENT for the admin app: invented partner organizations with
// their seats, and invented rights complaints. The first two organizations mirror the
// sample partner workspaces so the admin and the workspace tell the same story.
import {
  seatsInUse,
  type PartnerOrganizationDetail,
  type PartnerSeat,
  type RightsComplaint,
  type SeatRole,
  type VerificationState,
} from '@film/domain';

const DAY = 24;
const hoursBefore = (now: Date, hours: number) =>
  new Date(now.getTime() - hours * 3_600_000).toISOString();

type DemoSeat = { id: string; name: string; role: SeatRole; invited?: true; daysAgo: number };
type DemoOrganization = {
  id: string;
  name: string;
  kind: string;
  verification: VerificationState;
  seatLimit: number;
  seats: DemoSeat[];
};

const ORGANIZATIONS: readonly DemoOrganization[] = [
  {
    id: 'org-harbor-lane',
    name: 'Harbor Lane Casting',
    kind: 'Casting company',
    verification: 'verified',
    seatLimit: 5,
    seats: [
      { id: 'seat-ruth', name: 'Ruth Adeyemi', role: 'owner', daysAgo: 96 },
      { id: 'seat-maya', name: 'Maya Collins', role: 'admin', daysAgo: 90 },
      { id: 'seat-ben', name: 'Ben Foster', role: 'recruiter', daysAgo: 61 },
      { id: 'seat-isha', name: 'Isha Patel', role: 'reviewer', daysAgo: 40 },
      {
        id: 'seat-invite-1',
        name: 'Invitation sent',
        role: 'recruiter',
        invited: true,
        daysAgo: 2,
      },
    ],
  },
  {
    id: 'org-asante-films',
    name: 'Asante Films',
    kind: 'Production company',
    verification: 'pending',
    seatLimit: 3,
    seats: [
      { id: 'seat-kofi', name: 'Kofi Asante', role: 'owner', daysAgo: 12 },
      { id: 'seat-maya-asante', name: 'Maya Collins', role: 'reviewer', daysAgo: 5 },
    ],
  },
  {
    id: 'org-northlight',
    name: 'Northlight Pictures',
    kind: 'Studio',
    verification: 'verified',
    seatLimit: 8,
    seats: [
      { id: 'seat-elena', name: 'Elena Marsh', role: 'owner', daysAgo: 140 },
      { id: 'seat-tom', name: 'Tom Okoro', role: 'owner', daysAgo: 131 },
      { id: 'seat-grace', name: 'Grace Lindqvist', role: 'admin', daysAgo: 88 },
      { id: 'seat-sam', name: 'Sam Whitlock', role: 'recruiter', daysAgo: 47 },
      { id: 'seat-callum', name: 'Callum Reyes', role: 'recruiter', daysAgo: 20 },
      { id: 'seat-nour', name: 'Nour Haddad', role: 'reviewer', daysAgo: 16 },
    ],
  },
  {
    id: 'org-bluecoat',
    name: 'Bluecoat Talent',
    kind: 'Talent agency',
    verification: 'verified',
    seatLimit: 3,
    seats: [
      { id: 'seat-fiona', name: 'Fiona Blake', role: 'owner', daysAgo: 75 },
      { id: 'seat-ravi', name: 'Ravi Menon', role: 'admin', daysAgo: 70 },
      { id: 'seat-jo', name: 'Jo Castellan', role: 'recruiter', daysAgo: 33 },
    ],
  },
];

/** A fresh, mutable copy of the demo partner organizations for one API instance. */
export function createDemoPartnerOrganizations(now: Date): PartnerOrganizationDetail[] {
  return ORGANIZATIONS.map((organization) => {
    const seats: PartnerSeat[] = organization.seats.map(({ invited, daysAgo, ...seat }) => ({
      ...seat,
      status: invited ? ('invited' as const) : ('active' as const),
      since: hoursBefore(now, daysAgo * DAY),
    }));
    return { ...organization, seats, seatsUsed: seatsInUse(seats), synthetic: true };
  });
}

type DemoComplaint = Omit<RightsComplaint, 'receivedAt' | 'status' | 'synthetic'> & {
  hoursAgo: number;
};

const COMPLAINTS: readonly DemoComplaint[] = [
  {
    id: 'rc-harbour-lights-score',
    hoursAgo: 80,
    claimType: 'copyright',
    complainant: { name: 'Ridgeway Sound', capacity: 'owner', statementConfirmed: true },
    subject: {
      type: 'portfolio_item',
      id: 'pf-demo-reel-2026',
      label: 'Portfolio item "Showreel 2026"',
      postedBy: 'Victor Hale',
    },
    claimedWork: 'The recording "Harbour Lights (Theme)", released by Ridgeway Sound.',
    description:
      'The reel uses ninety seconds of our recording as its soundtrack. We did not license it for this use and were not asked.',
  },
  {
    id: 'rc-headshot-reuse',
    hoursAgo: 30,
    claimType: 'likeness',
    complainant: { name: 'Amara Okafor', capacity: 'owner', statementConfirmed: true },
    subject: {
      type: 'listing',
      id: 'lst-extras-evening-shoot',
      label: 'Listing "Extras for an evening shoot"',
      postedBy: 'Brightway Extras',
    },
    claimedWork: 'My headshot, taken by a photographer I hired, as shown on my profile.',
    description:
      'This listing uses my headshot as its picture. I have never worked with this company and did not agree to it.',
  },
  {
    id: 'rc-script-title',
    hoursAgo: 9,
    claimType: 'copyright',
    complainant: { name: 'Halden Literary', capacity: 'agent', statementConfirmed: false },
    subject: {
      type: 'post',
      id: 'post-low-tide-update',
      label: 'Post by Lena Park',
      postedBy: 'Lena Park',
    },
    claimedWork: 'A screenplay with a similar title, written by a client of ours.',
    description:
      'The post announces a script whose title is close to our client’s. We have not seen the script itself.',
  },
];

/** A fresh, mutable copy of the demo rights complaints for one API instance. */
export function createDemoRightsComplaints(now: Date): RightsComplaint[] {
  return COMPLAINTS.map(({ hoursAgo, ...item }) => ({
    ...item,
    complainant: { ...item.complainant },
    subject: { ...item.subject },
    status: 'open' as const,
    receivedAt: hoursBefore(now, hoursAgo),
    synthetic: true,
  }));
}
