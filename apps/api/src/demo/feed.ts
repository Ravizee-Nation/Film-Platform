// SYNTHETIC DEMONSTRATION CONTENT. Every person, organization, project and
// opportunity here is invented. Served only when DEMO_CONTENT is on (never in
// production; see packages/domain/src/env.ts).
import { formatDate, type FeedAuthor, type FeedComment, type FeedItem } from '@film/domain';
import { demoEventDate, demoOpportunities } from './opportunities';

const agency: FeedAuthor = {
  id: 'org-ravizee',
  name: 'Ravizee Nation Agency',
  headline: 'Platform operator',
  type: 'agency',
  verified: true,
};
const harbor: FeedAuthor = {
  id: 'org-harbor-lane',
  name: 'Harbor Lane Casting',
  headline: 'Casting · London',
  type: 'organization',
  verified: true,
};
const northlight: FeedAuthor = {
  id: 'org-northlight',
  name: 'Northlight Pictures',
  headline: 'Studio · Manchester',
  type: 'organization',
  verified: true,
};
const ridgeway: FeedAuthor = {
  id: 'org-ridgeway',
  name: 'Ridgeway Sound',
  headline: 'Music label · Bristol',
  type: 'organization',
  verified: true,
};
const foundry: FeedAuthor = {
  id: 'org-story-foundry',
  name: 'Story Foundry Lab',
  headline: 'Writers’ development programme',
  type: 'organization',
  verified: true,
};
const amara: FeedAuthor = {
  id: 'mem-amara',
  name: 'Amara Okafor',
  headline: 'Actor · Voice artist · London',
  type: 'member',
  verified: false,
};
const diego: FeedAuthor = {
  id: 'mem-diego',
  name: 'Diego Ruiz',
  headline: 'Composer · Producer · Leeds',
  type: 'member',
  verified: false,
};
const lena: FeedAuthor = {
  id: 'mem-lena',
  name: 'Lena Park',
  headline: 'Screenwriter · Glasgow',
  type: 'member',
  verified: false,
};
const kofi: FeedAuthor = {
  id: 'mem-kofi',
  name: 'Kofi Asante',
  headline: 'Director · Producer · Birmingham',
  type: 'member',
  verified: false,
};
const priya: FeedAuthor = {
  id: 'mem-priya',
  name: 'Priya Shah',
  headline: 'Dancer · Choreographer · Bristol',
  type: 'member',
  verified: false,
};
const tomas: FeedAuthor = {
  id: 'mem-tomas',
  name: 'Tomás Barros',
  headline: 'Cinematographer · Cardiff',
  type: 'member',
  verified: false,
};

type DemoItem = Omit<FeedItem, 'publishedAt' | 'synthetic'> & { minutesAgo: number };

/** Newest first. `minutesAgo` keeps timestamps fresh relative to the request. */
export const DEMO_FEED: readonly DemoItem[] = [
  {
    id: 'demo-feed-001',
    kind: 'news',
    author: agency,
    minutesAgo: 120,
    pinned: true,
    title: 'Regional production fund opens applications in January',
    body: 'What qualifies, the key dates, and how to prepare a pitch deck that reviewers can assess quickly. Applications are reviewed by the fund, not by the platform.',
    link: { type: 'resource', id: 'res-fund-guide', label: 'Read the guide' },
    facts: ['Opens 12 Jan 2027', 'Guidance'],
    stats: { applause: 214, comments: 31 },
  },
  {
    id: 'demo-feed-002',
    kind: 'casting',
    author: harbor,
    minutesAgo: 180,
    pinned: false,
    title: 'Lead role: "Mara" in the feature film "Salt Road"',
    body: 'Seeking an actor with a playing age of 25 to 35 for a grounded coastal drama. Self-tapes of scene 14 only at this stage.',
    link: { type: 'opportunity', id: 'opp-salt-road-mara', label: 'View casting call' },
    facts: ['London', 'Paid · union scale', 'Closes 18 Jan 2027'],
    stats: { applause: 96, comments: 12 },
  },
  {
    id: 'demo-feed-003',
    kind: 'post',
    author: amara,
    minutesAgo: 240,
    pinned: false,
    body: 'Wrapped my first short as lead. Two minutes from the edit, with huge thanks to the whole crew.',
    media: {
      kind: 'video',
      alt: 'Two-minute reel: a woman walks a windy seafront at dusk, then argues quietly in a kitchen',
      length: 124,
    },
    facts: [],
    stats: { applause: 48, comments: 6 },
  },
  {
    id: 'demo-feed-004',
    kind: 'job',
    author: northlight,
    minutesAgo: 300,
    pinned: false,
    title: 'Second assistant director, six-week shoot',
    body: 'Experienced 2nd AD for a March shoot in the North West. Scheduling software experience required.',
    link: { type: 'opportunity', id: 'opp-northlight-2ad', label: 'View job' },
    facts: ['Manchester', 'Paid · day rate', 'Starts 1 Mar 2027'],
    stats: { applause: 22, comments: 3 },
  },
  {
    id: 'demo-feed-005',
    kind: 'event',
    author: foundry,
    minutesAgo: 420,
    pinned: false,
    title: 'Pitch clinic: loglines that land',
    body: 'A free two-hour online workshop for writers with a feature in development. Bring one logline; leave with three better ones.',
    link: { type: 'event', id: 'evt-pitch-clinic', label: 'See event' },
    facts: ['Online', 'Free', '21 Jan 2027'],
    stats: { applause: 64, comments: 9 },
  },
  {
    id: 'demo-feed-006',
    kind: 'collaboration',
    author: kofi,
    minutesAgo: 480,
    pinned: false,
    title: 'Looking for a composer for a short drama',
    body: 'Fifteen-minute short about two brothers running a barbershop. Strings or minimal piano. Deferred pay with festival budget for licensing.',
    link: { type: 'project', id: 'proj-two-chairs', label: 'View project' },
    facts: ['Remote', 'Deferred pay'],
    stats: { applause: 17, comments: 8 },
  },
  {
    id: 'demo-feed-007',
    kind: 'post',
    author: diego,
    minutesAgo: 600,
    pinned: false,
    body: 'New cue for a thriller trailer, built around a detuned music box. Feedback welcome.',
    media: {
      kind: 'audio',
      alt: 'Ninety-second instrumental cue: a slightly detuned music box over a low pulsing synth',
      length: 92,
    },
    facts: [],
    stats: { applause: 39, comments: 11 },
  },
  {
    id: 'demo-feed-008',
    kind: 'studio_update',
    author: northlight,
    minutesAgo: 720,
    pinned: false,
    title: '"Salt Road" moves into pre-production',
    body: 'We are building the crew now. Heads of department are confirmed; trainee places open next month.',
    facts: ['Pre-production'],
    stats: { applause: 133, comments: 14 },
  },
  {
    id: 'demo-feed-009',
    kind: 'resource',
    author: agency,
    minutesAgo: 900,
    pinned: false,
    title: 'Self-tape checklist',
    body: 'Framing, sound, lighting and slating: a one-page guide that casting teams on the platform agreed on.',
    link: { type: 'resource', id: 'res-self-tape', label: 'Open checklist' },
    media: { kind: 'document', alt: 'One-page PDF checklist for recording self-tapes', length: 1 },
    facts: ['Guide'],
    stats: { applause: 301, comments: 22 },
  },
  {
    id: 'demo-feed-010',
    kind: 'partner_announcement',
    author: ridgeway,
    minutesAgo: 1080,
    pinned: false,
    title: 'Open call for sync-ready tracks',
    body: 'We are building a catalogue of instrumental tracks for film and TV placement. Writers keep their copyright; terms are shown before you submit.',
    link: { type: 'opportunity', id: 'opp-ridgeway-sync', label: 'View call' },
    facts: ['Music', 'Closes 31 Jan 2027'],
    stats: { applause: 77, comments: 19 },
  },
  {
    id: 'demo-feed-011',
    kind: 'project_update',
    author: lena,
    minutesAgo: 1320,
    pinned: false,
    title: '"Salt Road", draft 4 is done',
    body: 'The fourth draft is locked for the table read. The script stays private; I am sharing it with the director and producers only.',
    facts: ['Screenplay', 'Private'],
    stats: { applause: 58, comments: 7 },
  },
  {
    id: 'demo-feed-012',
    kind: 'casting',
    author: harbor,
    minutesAgo: 1500,
    pinned: false,
    title: 'Dancers for a period ballroom sequence',
    body: 'Eight dancers with ballroom or Latin training for two shoot days. Choreography rehearsals are paid.',
    link: { type: 'opportunity', id: 'opp-ballroom', label: 'View casting call' },
    facts: ['London', 'Paid · day rate', 'Closes 25 Jan 2027'],
    stats: { applause: 41, comments: 5 },
  },
  {
    id: 'demo-feed-013',
    kind: 'post',
    author: priya,
    minutesAgo: 1700,
    pinned: false,
    body: 'Rehearsal footage from this week. Twelve dancers, one take, no cuts.',
    media: {
      kind: 'video',
      alt: 'Wide shot of twelve dancers rehearsing a synchronised routine in a studio',
      length: 58,
    },
    facts: [],
    stats: { applause: 112, comments: 15 },
  },
  {
    id: 'demo-feed-014',
    kind: 'job',
    author: harbor,
    minutesAgo: 2000,
    pinned: false,
    title: 'Casting assistant (12-month contract)',
    body: 'Support a busy casting office: scheduling auditions, managing self-tapes and talent communications.',
    link: { type: 'opportunity', id: 'opp-casting-assistant', label: 'View job' },
    facts: ['London', 'Salaried'],
    stats: { applause: 26, comments: 2 },
  },
  {
    id: 'demo-feed-015',
    kind: 'post',
    author: tomas,
    minutesAgo: 2400,
    pinned: false,
    body: 'Testing a vintage anamorphic set for a client music video. Night exteriors, available light only.',
    media: {
      kind: 'image',
      alt: 'A rain-soaked street at night with neon reflections and oval bokeh',
    },
    facts: [],
    stats: { applause: 84, comments: 10 },
  },
  {
    id: 'demo-feed-016',
    kind: 'event',
    author: agency,
    minutesAgo: 2900,
    pinned: false,
    title: 'Industry meet-up: Manchester',
    body: 'An evening for crew, performers and producers to meet in person. Capacity is limited; RSVP opens to verified members first.',
    link: { type: 'event', id: 'evt-mcr-meetup', label: 'See event' },
    facts: ['Manchester', 'Free', '6 Feb 2027'],
    stats: { applause: 95, comments: 13 },
  },
  {
    id: 'demo-feed-017',
    kind: 'resource',
    author: foundry,
    minutesAgo: 3400,
    pinned: false,
    title: 'Mentorship programme for first-time writers',
    body: 'Twelve weeks with a working screenwriter. Applications are reviewed by the programme; the platform does not charge any fee.',
    link: { type: 'opportunity', id: 'opp-foundry-mentor', label: 'View programme' },
    facts: ['Remote', 'Free', 'Closes 14 Feb 2027'],
    stats: { applause: 142, comments: 20 },
  },
  {
    id: 'demo-feed-018',
    kind: 'collaboration',
    author: lena,
    minutesAgo: 4100,
    pinned: false,
    title: 'Seeking a co-writer for a limited series',
    body: 'Six-part thriller set around a Scottish ferry route. Looking for a co-writer with TV drama credits.',
    link: { type: 'project', id: 'proj-crossing', label: 'View project' },
    facts: ['Remote', 'Development'],
    stats: { applause: 33, comments: 12 },
  },
];

const DATE_FACT = /^\d{1,2} [A-Z][a-z]{2} \d{4}$/;

/** Demo items with timestamps relative to `now`, marked synthetic. */
export function demoFeed(now: Date): FeedItem[] {
  const listings = new Map(demoOpportunities(now).map((listing) => [listing.id, listing]));
  return DEMO_FEED.map(({ minutesAgo, ...item }) => {
    // Dates come from the linked listing, so the feed and Opportunities agree.
    const deadline = item.link ? listings.get(item.link.id)?.deadline : undefined;
    const eventDate = item.link ? demoEventDate(item.link.id, now) : undefined;
    return {
      ...item,
      facts: item.facts.map((fact) => {
        if (eventDate && DATE_FACT.test(fact)) return formatDate(eventDate);
        if (deadline && fact.startsWith('Closes ')) return `Closes ${formatDate(deadline)}`;
        return fact;
      }),
      publishedAt: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
      synthetic: true,
    };
  });
}

const COMMENTERS: readonly FeedAuthor[] = [amara, diego, lena, kofi, priya, tomas];
const COMMENTS: readonly string[] = [
  'Thanks for sharing this. Passing it to my collective.',
  'Really useful, especially the part about deadlines.',
  'Congratulations to everyone involved.',
  'Is there a version of this for people outside London?',
  'Saw this last week and it has stayed with me.',
  'Following along. Good luck with the next stage.',
  'This is exactly what I was looking for.',
];

/** The latest few invented comments on a feed item, oldest first. Stable for a given item. */
export function demoComments(item: FeedItem, shown: number): FeedComment[] {
  const count = Math.min(item.stats.comments, shown);
  const seed = Number(item.id.replace(/\D/g, '')) || 0;
  const published = Date.parse(item.publishedAt);
  return Array.from({ length: count }, (_unused, index) => {
    const author = COMMENTERS.filter((candidate) => candidate.id !== item.author.id)[
      (seed + index * 2) % (COMMENTERS.length - 1)
    ]!;
    return {
      id: `${item.id}-c${index + 1}`,
      author,
      body: COMMENTS[(seed + index * 3) % COMMENTS.length]!,
      // Spread between publication and now, never before the item itself.
      postedAt: new Date(published + (index + 1) * 4 * 60_000).toISOString(),
      synthetic: true,
    };
  });
}
