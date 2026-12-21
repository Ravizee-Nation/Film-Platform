// SYNTHETIC DEMONSTRATION CONTENT. Every listing, organization, role and date here
// is invented. Served only when DEMO_CONTENT is on (never in production).
// IDs match the links in demo/feed.ts and the organizations in demo/directory.ts.
import {
  formatDate,
  opportunityStatus,
  type ApplicationMaterial,
  type ApplicationQuestion,
  type OpportunityDetail,
} from '@film/domain';

type Org = OpportunityDetail['organization'];
const harbor: Org = { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true };
const northlight: Org = { id: 'org-northlight', name: 'Northlight Pictures', verified: true };
const ridgeway: Org = { id: 'org-ridgeway', name: 'Ridgeway Sound', verified: true };
const foundry: Org = { id: 'org-story-foundry', name: 'Story Foundry Lab', verified: true };
const asante: Org = { id: 'org-asante-films', name: 'Asante Films', verified: false };
const agency: Org = { id: 'org-ravizee', name: 'Ravizee Nation Agency', verified: true };

type DemoOpportunity = Omit<
  OpportunityDetail,
  'deadline' | 'status' | 'postedAt' | 'synthetic' | 'dates'
> & {
  /** Days from the request until the last day to apply; negative once closed. */
  closesInDays?: number;
  postedDaysAgo: number;
  /** Fixed text, or text built from the date an event falls on. */
  dates: string | { eventInDays: number; time: string };
};

const material = (
  key: string,
  kind: ApplicationMaterial['kind'],
  label: string,
  required: boolean,
  originalWork: boolean,
  note?: string,
): ApplicationMaterial => ({ key, kind, label, required, originalWork, ...(note ? { note } : {}) });

const question = (
  key: string,
  label: string,
  type: ApplicationQuestion['type'],
  required: boolean,
  maxLength: number,
  help?: string,
): ApplicationQuestion => ({ key, label, type, required, maxLength, ...(help ? { help } : {}) });

const yesNo = (key: string, label: string, help?: string) =>
  question(key, label, 'yes_no', true, 3, help);

const ADULTS = 'You must be 18 or over.';
const RIGHT_TO_WORK = 'You must have the right to work in the UK.';

const performanceRights = (org: string) =>
  `Your headshots, reels and tapes stay yours. ${org} may view them only to consider you for this listing, and may not publish or share them.`;
const writingRights = (org: string) =>
  `You keep the copyright in everything you submit. ${org} may read it only to assess this submission. Sending it grants no option, licence or exclusivity.`;
const NO_WORK = 'No creative work is requested for this listing.';

export const DEMO_OPPORTUNITIES: readonly DemoOpportunity[] = [
  {
    id: 'opp-salt-road-mara',
    kind: 'casting_call',
    title: 'Lead role: "Mara" in the feature film "Salt Road"',
    organization: harbor,
    summary:
      'An actor with a playing age of 25 to 35 for a grounded coastal drama. Self-tapes of scene 14 only at this stage.',
    location: 'London',
    workMode: 'on_site',
    compensation: 'paid',
    compensationNote: 'Union scale',
    disciplines: ['actor'],
    closesInDays: 28,
    postedDaysAgo: 3,
    description:
      'Mara returns to the fishing town she left at nineteen to sell her late father’s boat, and finds the town has other plans for it. The role carries the film: she is in almost every scene.',
    sections: [
      {
        heading: 'The role',
        items: [
          'Playing age 25 to 35',
          'A natural coastal or northern English accent, or the ability to hold one',
          'Comfortable working on and around boats; swimming is not required',
        ],
      },
      {
        heading: 'What happens next',
        items: [
          'Self-tapes are reviewed after the closing date',
          'Recalls are held in person in London',
          'Everyone who applies hears back, whatever the outcome',
        ],
      },
    ],
    eligibility: [ADULTS, RIGHT_TO_WORK, 'Available for a seven-week shoot in spring 2027.'],
    dates: 'Seven-week shoot in spring 2027, on location in the North East.',
    applyMode: 'application',
    materials: [
      material('headshot', 'headshot', 'Headshot', true, false, 'Taken in the last 12 months.'),
      material(
        'self_tape',
        'self_tape',
        'Self-tape of scene 14',
        true,
        true,
        'Up to 3 minutes, landscape.',
      ),
      material('showreel', 'showreel', 'Showreel', false, true, 'Up to 4 minutes.'),
      material('resume', 'resume', 'Acting CV', true, false),
    ],
    questions: [
      yesNo('available', 'Are you available for the whole shoot?'),
      question('accent', 'Which accents can you hold for a full shoot?', 'text', true, 120),
      question('rep', 'Agent or representative, if you have one', 'text', false, 120),
    ],
    reviewedBy:
      'Applications are read by the casting team at Harbor Lane Casting, not by the platform.',
    rightsNotice: performanceRights('Harbor Lane Casting'),
  },
  {
    id: 'opp-harbor-open-day',
    kind: 'audition',
    title: 'Open audition day for new screen actors',
    organization: harbor,
    summary:
      'Ten-minute slots with a casting associate for actors without representation. Bring one prepared speech.',
    location: 'London',
    workMode: 'on_site',
    compensation: 'free',
    disciplines: ['actor', 'voice_artist'],
    closesInDays: 5,
    postedDaysAgo: 9,
    description:
      'Twice a year we meet actors we have not seen before. This is a general meeting, not a casting for a specific production. Slots are allocated after the closing date.',
    sections: [
      {
        heading: 'On the day',
        items: [
          'One contemporary speech of up to two minutes',
          'A short conversation about the work you want to do',
          'Step-free access; tell us about any access needs when you apply',
        ],
      },
    ],
    eligibility: [ADULTS, 'Not currently represented by an agent.'],
    dates: 'One Saturday in late January 2027. Your slot time is confirmed by message.',
    applyMode: 'application',
    materials: [
      material('headshot', 'headshot', 'Headshot', true, false),
      material(
        'resume',
        'resume',
        'Acting CV',
        false,
        false,
        'Training counts if you have no credits.',
      ),
    ],
    questions: [
      yesNo('unrepresented', 'Are you currently without an agent?'),
      question('access', 'Any access needs we should plan for?', 'text', false, 200),
    ],
    reviewedBy: 'Slots are allocated by Harbor Lane Casting, not by the platform.',
    rightsNotice: performanceRights('Harbor Lane Casting'),
  },
  {
    id: 'opp-ballroom',
    kind: 'casting_call',
    title: 'Dancers for a period ballroom sequence',
    organization: harbor,
    summary:
      'Eight dancers with ballroom or Latin training for two shoot days. Choreography rehearsals are paid.',
    location: 'London',
    workMode: 'on_site',
    compensation: 'paid',
    compensationNote: 'Day rate',
    disciplines: ['dancer', 'choreographer'],
    closesInDays: 35,
    postedDaysAgo: 2,
    description:
      'A 1930s ballroom scene for a returning period drama. The sequence is a foxtrot that breaks into a waltz, filmed over two days with three paid rehearsal days beforehand.',
    sections: [
      {
        heading: 'What we are looking for',
        items: [
          'Strong ballroom or Latin training',
          'Experience dancing in period costume is useful, not essential',
          'Pairs may apply together; say so in your note',
        ],
      },
    ],
    eligibility: [ADULTS, RIGHT_TO_WORK],
    dates: 'Three rehearsal days and two shoot days in March 2027.',
    applyMode: 'application',
    materials: [
      material('headshot', 'headshot', 'Headshot and full-length photo', true, false),
      material('showreel', 'showreel', 'Dance reel', true, true, 'Up to 2 minutes.'),
    ],
    questions: [
      yesNo('available', 'Are you available for all five days?'),
      question('training', 'Your ballroom or Latin training', 'long_text', true, 400),
    ],
    reviewedBy: 'Applications are read by Harbor Lane Casting and the production’s choreographer.',
    rightsNotice: performanceRights('Harbor Lane Casting'),
  },
  {
    id: 'opp-casting-assistant',
    kind: 'crew_job',
    title: 'Casting assistant (12-month contract)',
    organization: harbor,
    summary:
      'Support a busy casting office: scheduling auditions, managing self-tapes and talent communications.',
    location: 'London',
    workMode: 'hybrid',
    compensation: 'paid',
    compensationNote: 'Salaried',
    disciplines: ['casting_director'],
    postedDaysAgo: 6,
    description:
      'You will keep three casting directors organised across film and television projects. The post suits someone at the start of a casting career. Applications are reviewed as they arrive.',
    sections: [
      {
        heading: 'What you will do',
        items: [
          'Schedule auditions and recalls',
          'Log and label self-tapes so directors can review them quickly',
          'Be the first point of contact for agents and actors',
        ],
      },
      {
        heading: 'What you need',
        items: ['Careful written communication', 'Discretion with confidential scripts and offers'],
      },
    ],
    eligibility: [ADULTS, RIGHT_TO_WORK],
    dates: 'Start date by agreement. Three days in the office, two remote.',
    applyMode: 'application',
    materials: [material('resume', 'resume', 'CV', true, false, 'Two pages at most.')],
    questions: [
      question('why', 'Why casting, and why now?', 'long_text', true, 600),
      question('notice', 'Your notice period', 'text', true, 60),
    ],
    reviewedBy: 'Applications are read by the office manager at Harbor Lane Casting.',
    rightsNotice: NO_WORK,
  },
  {
    id: 'opp-northlight-2ad',
    kind: 'crew_job',
    title: 'Second assistant director, six-week shoot',
    organization: northlight,
    summary:
      'Experienced 2nd AD for a March shoot in the North West. Scheduling software experience required.',
    location: 'Manchester',
    workMode: 'on_site',
    compensation: 'paid',
    compensationNote: 'Day rate',
    disciplines: ['assistant_director'],
    closesInDays: 20,
    postedDaysAgo: 4,
    description:
      'A contemporary feature with a cast of fourteen and a compact unit. You will run the base, produce the call sheet and look after the cast from pick-up to wrap.',
    sections: [
      {
        heading: 'What you need',
        items: [
          'At least two feature or high-end television credits as 2nd AD',
          'Confident with scheduling software and call sheets',
          'A full driving licence',
        ],
      },
    ],
    eligibility: [ADULTS, RIGHT_TO_WORK],
    dates: 'Two weeks of prep, then a six-week shoot starting early March 2027.',
    applyMode: 'application',
    materials: [material('resume', 'resume', 'CV with credits', true, false)],
    questions: [
      yesNo('available', 'Are you available for prep and the full shoot?'),
      yesNo('licence', 'Do you hold a full driving licence?'),
      question('software', 'Scheduling software you have used', 'text', true, 160),
    ],
    reviewedBy: 'Applications are read by the first assistant director and the line producer.',
    rightsNotice: NO_WORK,
  },
  {
    id: 'opp-northlight-regional-stories',
    kind: 'studio_request',
    title: 'Pitch decks wanted: stories set outside London',
    organization: northlight,
    summary:
      'Feature and limited-series pitches rooted in a specific UK region. One deck per writer or team.',
    location: 'Online',
    workMode: 'remote',
    compensation: 'unpaid',
    compensationNote: 'No fee to submit; no payment for submitting',
    disciplines: ['screenwriter', 'producer', 'director'],
    closesInDays: 45,
    postedDaysAgo: 5,
    description:
      'Our development team reads every deck. We are looking for stories that could only happen where they are set. If we want to read a script, we will ask you for it separately.',
    sections: [
      {
        heading: 'What to send',
        items: [
          'A pitch deck of up to 12 pages',
          'A one-page synopsis',
          'Do not send a full script at this stage',
        ],
      },
      {
        heading: 'What happens next',
        items: [
          'You will hear back within eight weeks of the closing date',
          'A request to read your script is not an offer',
        ],
      },
    ],
    eligibility: [ADULTS, 'You must own or control the rights to the story you pitch.'],
    dates: 'Responses within eight weeks of the closing date.',
    applyMode: 'application',
    materials: [
      material('deck', 'pitch_deck', 'Pitch deck', true, true, 'PDF, up to 12 pages.'),
      material('synopsis', 'script', 'One-page synopsis', true, true),
    ],
    questions: [
      question('region', 'Where is the story set?', 'text', true, 80),
      yesNo('rights', 'Do you own or control all rights in this story?'),
      question('team', 'Who else is attached, if anyone?', 'long_text', false, 400),
    ],
    reviewedBy: 'Decks are read by the development team at Northlight Pictures.',
    rightsNotice: writingRights('Northlight Pictures'),
  },
  {
    id: 'opp-northlight-shorts-prize',
    kind: 'competition',
    title: 'Northlight short script prize 2027',
    organization: northlight,
    summary:
      'Short film scripts of up to 15 pages from writers without a produced feature. One winner is developed with the studio.',
    location: 'Online',
    workMode: 'remote',
    compensation: 'prize',
    compensationNote: 'Development with the studio; no entry fee',
    disciplines: ['screenwriter', 'playwright'],
    closesInDays: 60,
    postedDaysAgo: 12,
    description:
      'An annual prize for short scripts. Entries are read without the writer’s name attached. The winning writer keeps their copyright and negotiates any production agreement separately.',
    sections: [
      {
        heading: 'Rules',
        items: [
          'One entry per writer',
          'Up to 15 pages in standard screenplay format',
          'Remove your name from the script itself',
        ],
      },
    ],
    eligibility: [
      ADULTS,
      'You have not had a feature film produced.',
      'The script is your own original work.',
    ],
    dates: 'Shortlist announced in April 2027.',
    applyMode: 'application',
    materials: [
      material('script', 'script', 'Short script', true, true, 'PDF, up to 15 pages, no name.'),
    ],
    questions: [
      question('logline', 'Logline', 'text', true, 200, 'One or two sentences.'),
      yesNo('original', 'Is this script entirely your own original work?'),
    ],
    reviewedBy: 'Entries are read by a panel chosen by Northlight Pictures.',
    rightsNotice: writingRights('Northlight Pictures'),
  },
  {
    id: 'opp-ridgeway-sync',
    kind: 'studio_request',
    title: 'Open call for sync-ready tracks',
    organization: ridgeway,
    summary:
      'Instrumental tracks for film and television placement. Writers keep their copyright; terms are shown before you submit.',
    location: 'Online',
    workMode: 'remote',
    compensation: 'unpaid',
    compensationNote: 'Placement fees are agreed separately',
    disciplines: ['composer', 'music_producer', 'musician'],
    closesInDays: 41,
    postedDaysAgo: 7,
    description:
      'We are building a catalogue of instrumental tracks to pitch for placements. Being selected means we will offer you a non-exclusive representation agreement to consider, nothing more.',
    sections: [
      {
        heading: 'What to send',
        items: [
          'Up to three instrumental tracks',
          'Tracks you wrote and recorded, with no uncleared samples',
          'Stems are not needed yet',
        ],
      },
    ],
    eligibility: [ADULTS, 'You control both the composition and the recording.'],
    dates: 'Selections confirmed within six weeks of the closing date.',
    applyMode: 'application',
    materials: [
      material('tracks', 'audio', 'Up to three tracks', true, true, 'WAV or high-quality MP3.'),
    ],
    questions: [
      yesNo('samples', 'Are the tracks free of uncleared samples?'),
      question('genres', 'Genres and moods', 'text', true, 160),
    ],
    reviewedBy: 'Tracks are heard by the sync team at Ridgeway Sound.',
    rightsNotice: writingRights('Ridgeway Sound'),
  },
  {
    id: 'opp-ridgeway-session-vocalist',
    kind: 'gig',
    title: 'Session vocalist for a film soundtrack',
    organization: ridgeway,
    summary:
      'An alto or mezzo for two studio days recording wordless vocal lines for a feature score.',
    location: 'Bristol',
    workMode: 'on_site',
    compensation: 'paid',
    compensationNote: 'Session fee',
    disciplines: ['vocalist'],
    closesInDays: 3,
    postedDaysAgo: 11,
    description:
      'The composer is looking for a close, breathy tone rather than a classical one. You will work from a guide track and notation.',
    sections: [
      {
        heading: 'What you need',
        items: ['Comfortable sight-reading simple lines', 'Experience recording to a click'],
      },
    ],
    eligibility: [ADULTS, RIGHT_TO_WORK],
    dates: 'Two consecutive studio days in February 2027.',
    applyMode: 'application',
    materials: [
      material(
        'demo',
        'audio',
        'Vocal demo',
        true,
        true,
        'Up to 2 minutes, unaccompanied or lightly accompanied.',
      ),
      material('resume', 'resume', 'Session credits', false, false),
    ],
    questions: [
      question('range', 'Your comfortable range', 'text', true, 60),
      yesNo('reads', 'Do you read notation?'),
    ],
    reviewedBy: 'Demos are heard by the composer and the session producer at Ridgeway Sound.',
    rightsNotice: performanceRights('Ridgeway Sound'),
  },
  {
    id: 'opp-asante-two-chairs',
    kind: 'collaboration',
    title: 'Composer and editor for the short film "Two Chairs"',
    organization: asante,
    summary:
      'A finished 14-minute short needs an editor for the final pass and an original score. Expenses covered; festival run planned.',
    location: 'Birmingham',
    workMode: 'hybrid',
    compensation: 'expenses',
    compensationNote: 'Travel and materials, plus a credit',
    disciplines: ['composer', 'editor'],
    closesInDays: 14,
    postedDaysAgo: 8,
    description:
      'Two Chairs is a two-hander shot over four days. The assembly is done. We are a small company and cannot pay fees on this one, which is why it is listed as a collaboration and not a job.',
    sections: [
      {
        heading: 'What we need',
        items: [
          'An editor for a fine cut and picture lock',
          'A composer for around six minutes of music',
          'Apply for one role or both',
        ],
      },
      {
        heading: 'What you get',
        items: [
          'Travel and materials covered',
          'A full credit',
          'A share of any prize money, set out in writing before you start',
        ],
      },
    ],
    eligibility: [ADULTS],
    dates: 'Picture lock by the end of February 2027.',
    applyMode: 'application',
    materials: [
      material(
        'portfolio',
        'portfolio',
        'Examples of your work',
        true,
        true,
        'Links or files; two or three pieces.',
      ),
    ],
    questions: [
      question('role', 'Which role are you applying for?', 'text', true, 60),
      question('approach', 'How would you approach it?', 'long_text', true, 600),
    ],
    reviewedBy: 'Applications are read by the director and producer at Asante Films.',
    rightsNotice: writingRights('Asante Films'),
  },
  {
    id: 'opp-foundry-mentor',
    kind: 'programme',
    title: 'Mentorship programme for first-time writers',
    organization: foundry,
    summary:
      'Twelve weeks with a working screenwriter. Applications are reviewed by the programme; no fee is charged.',
    location: 'Online',
    workMode: 'remote',
    compensation: 'free',
    disciplines: ['screenwriter', 'playwright'],
    closesInDays: 55,
    postedDaysAgo: 1,
    description:
      'Eight writers are paired with a mentor for fortnightly sessions on a script of their own. The programme is free and takes no stake in your work.',
    sections: [
      {
        heading: 'What you get',
        items: [
          'Six one-to-one sessions',
          'Two group workshops',
          'Written notes on one full draft',
        ],
      },
    ],
    eligibility: [ADULTS, 'You have not been paid to write for screen before.'],
    dates: 'Twelve weeks from April 2027, evenings, online.',
    applyMode: 'application',
    materials: [
      material('sample', 'script', 'Writing sample', true, true, 'Ten pages of any script.'),
    ],
    questions: [
      question('project', 'The script you would work on', 'long_text', true, 600),
      question('goal', 'What you want from a mentor', 'long_text', true, 400),
    ],
    reviewedBy: 'Applications are read by Story Foundry Lab’s programme team.',
    rightsNotice: writingRights('Story Foundry Lab'),
  },
  {
    id: 'evt-pitch-clinic',
    kind: 'event',
    title: 'Pitch clinic: loglines that land',
    organization: foundry,
    summary:
      'A free two-hour online workshop for writers with a feature in development. Bring one logline; leave with three better ones.',
    location: 'Online',
    workMode: 'remote',
    compensation: 'free',
    disciplines: ['screenwriter', 'producer'],
    closesInDays: 30,
    postedDaysAgo: 4,
    description:
      'A practical session. You will rewrite your logline three times with feedback from the room. Places are limited to thirty.',
    sections: [{ heading: 'Bring', items: ['One logline for a feature you are developing'] }],
    eligibility: [ADULTS],
    dates: { eventInDays: 31, time: '6pm to 8pm (UK time), online' },
    applyMode: 'rsvp',
    materials: [],
    questions: [question('logline', 'Your current logline', 'text', true, 200)],
    reviewedBy: 'Places are allocated by Story Foundry Lab in the order requests arrive.',
    rightsNotice: 'Your logline is shared with the workshop group on the day and stays yours.',
  },
  {
    id: 'evt-mcr-meetup',
    kind: 'event',
    title: 'Industry meet-up: Manchester',
    organization: agency,
    summary:
      'An evening for crew, performers and producers to meet in person. Capacity is limited; RSVP opens to verified members first.',
    location: 'Manchester',
    workMode: 'on_site',
    compensation: 'free',
    disciplines: [],
    closesInDays: 44,
    postedDaysAgo: 2,
    description:
      'No panels and no pitches: a room, name badges and a host who will introduce you. The venue has step-free access.',
    sections: [
      { heading: 'Good to know', items: ['Free to attend', 'Over-18s only', 'Step-free venue'] },
    ],
    eligibility: [ADULTS],
    dates: { eventInDays: 47, time: '6:30pm to 9pm, central Manchester' },
    applyMode: 'rsvp',
    materials: [],
    questions: [question('access', 'Any access needs we should plan for?', 'text', false, 200)],
    reviewedBy: 'Places are allocated by Ravizee Nation Agency.',
    rightsNotice: NO_WORK,
  },
  {
    id: 'opp-harbor-voices-closed',
    kind: 'casting_call',
    title: 'Voice cast for an animated short',
    organization: harbor,
    summary: 'Four character voices for a seven-minute animated short. This call has closed.',
    location: 'Online',
    workMode: 'remote',
    compensation: 'paid',
    compensationNote: 'Session fee',
    disciplines: ['voice_artist', 'actor'],
    closesInDays: -21,
    postedDaysAgo: 50,
    description:
      'Four characters: a lighthouse keeper, two gulls and the sea. Recording was remote from your own setup.',
    sections: [{ heading: 'The roles', items: ['Keeper', 'First gull', 'Second gull', 'The sea'] }],
    eligibility: [ADULTS],
    dates: 'Recorded remotely.',
    applyMode: 'application',
    materials: [material('demo', 'audio', 'Voice reel', true, true)],
    questions: [question('setup', 'Your recording setup', 'text', true, 200)],
    reviewedBy: 'Applications were read by Harbor Lane Casting.',
    rightsNotice: performanceRights('Harbor Lane Casting'),
  },
];

const DAY_MS = 86_400_000;
const isoDate = (now: Date, days: number) =>
  new Date(now.getTime() + days * DAY_MS).toISOString().slice(0, 10);

function stamp(listing: DemoOpportunity, now: Date): OpportunityDetail {
  const { closesInDays, postedDaysAgo, dates, ...rest } = listing;
  const deadline = closesInDays === undefined ? undefined : isoDate(now, closesInDays);
  return {
    ...rest,
    dates:
      typeof dates === 'string'
        ? dates
        : `${formatDate(isoDate(now, dates.eventInDays))}, ${dates.time}`,
    ...(deadline ? { deadline } : {}),
    status: opportunityStatus(deadline, now),
    postedAt: isoDate(now, -postedDaysAgo),
    synthetic: true,
  };
}

/** Demo listings with dates relative to `now`, so the demonstration never goes stale. */
export function demoOpportunities(now: Date): OpportunityDetail[] {
  return DEMO_OPPORTUNITIES.map((listing) => stamp(listing, now));
}

/** How many of an organization's listings are still accepting applications. */
export function openOpportunityCount(organizationId: string): number {
  return DEMO_OPPORTUNITIES.filter(
    (listing) =>
      listing.organization.id === organizationId &&
      (listing.closesInDays === undefined || listing.closesInDays >= 0),
  ).length;
}

/** The date a demo event falls on, for the feed's fact chips. */
export function demoEventDate(id: string, now: Date): string | undefined {
  const dates = DEMO_OPPORTUNITIES.find((listing) => listing.id === id)?.dates;
  return dates && typeof dates !== 'string' ? isoDate(now, dates.eventInDays) : undefined;
}
