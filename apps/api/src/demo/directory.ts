// SYNTHETIC DEMONSTRATION CONTENT. Every person, organization, project and credit
// here is invented. Served only when DEMO_CONTENT is on (never in production).
// IDs match the authors in demo/feed.ts so the feed and Discover describe one world.
import type {
  OrganizationSummary,
  PersonProfile,
  ProjectDetail,
  ProjectSummary,
} from '@film/domain';

type Person = Omit<PersonProfile, 'synthetic' | 'creditsCount' | 'portfolioCount'>;

const p = (person: Person): PersonProfile => ({
  ...person,
  creditsCount: person.credits.length,
  portfolioCount: person.portfolio.length + person.restrictedPortfolioCount,
  synthetic: true,
});

export const DEMO_PEOPLE: readonly PersonProfile[] = [
  p({
    id: 'mem-amara',
    name: 'Amara Okafor',
    headline: 'Actor and voice artist',
    primaryDiscipline: 'actor',
    disciplines: ['actor', 'voice_artist'],
    location: 'London',
    availability: 'available',
    experience: 'emerging',
    verified: false,
    skills: ['Screen acting', 'Stage combat', 'RP and Nigerian accents', 'Audiobook narration'],
    about:
      'Screen and stage actor with a background in devised theatre. Recently led a short drama and voiced two audio series.',
    languages: ['English', 'Igbo'],
    credits: [
      { title: 'Low Tide', role: 'Lead', year: 2026, format: 'Short film' },
      { title: 'The Night Bus', role: 'Supporting', year: 2025, format: 'Stage play' },
      { title: 'Signal Lost', role: 'Narrator', year: 2025, format: 'Audio drama' },
    ],
    portfolio: [
      {
        id: 'pf-amara-1',
        title: 'Headshot, Studio 2026',
        kind: 'image',
        alt: 'Studio headshot of a woman in a dark jumper against a grey backdrop',
      },
      {
        id: 'pf-amara-2',
        title: 'Showreel 2026',
        kind: 'video',
        alt: 'Two-minute showreel with three contrasting dramatic scenes',
      },
    ],
    restrictedPortfolioCount: 2,
  }),
  p({
    id: 'mem-diego',
    name: 'Diego Ruiz',
    headline: 'Composer and music producer',
    primaryDiscipline: 'composer',
    disciplines: ['composer', 'music_producer', 'musician'],
    location: 'Leeds',
    availability: 'available',
    experience: 'established',
    verified: false,
    skills: ['Orchestral scoring', 'Synth design', 'Guitar', 'Mixing'],
    about:
      'Writes music for film and trailers, from string quartets to analogue synths. Works to picture and delivers stems.',
    languages: ['English', 'Spanish'],
    credits: [
      { title: 'Paper Lanterns', role: 'Composer', year: 2026, format: 'Feature film' },
      { title: 'Northern Line', role: 'Composer', year: 2024, format: 'Documentary' },
    ],
    portfolio: [
      {
        id: 'pf-diego-1',
        title: 'Thriller cue: Music Box',
        kind: 'audio',
        alt: 'Ninety-second instrumental cue with a detuned music box and low synth',
      },
      {
        id: 'pf-diego-2',
        title: 'Strings reel',
        kind: 'audio',
        alt: 'Three-minute montage of string quartet cues',
      },
    ],
    restrictedPortfolioCount: 4,
  }),
  p({
    id: 'mem-lena',
    name: 'Lena Park',
    headline: 'Screenwriter',
    primaryDiscipline: 'screenwriter',
    disciplines: ['screenwriter', 'script_editor'],
    location: 'Glasgow',
    availability: 'limited',
    experience: 'established',
    verified: false,
    skills: ['Feature drama', 'Limited series', 'Script notes', 'Adaptation'],
    about:
      'Writes grounded character drama. Her feature "Salt Road" is in pre-production. Scripts are shared on request only.',
    languages: ['English', 'Korean'],
    credits: [
      { title: 'Salt Road', role: 'Writer', year: 2027, format: 'Feature film' },
      { title: 'Small Hours', role: 'Writer', year: 2024, format: 'Short film' },
    ],
    portfolio: [
      {
        id: 'pf-lena-1',
        title: 'Writing sample: opening ten pages',
        kind: 'document',
        alt: 'Ten-page PDF writing sample from an original drama',
      },
    ],
    restrictedPortfolioCount: 3,
  }),
  p({
    id: 'mem-kofi',
    name: 'Kofi Asante',
    headline: 'Director and producer',
    primaryDiscipline: 'director',
    disciplines: ['director', 'producer'],
    location: 'Birmingham',
    availability: 'limited',
    experience: 'established',
    verified: false,
    skills: ['Drama direction', 'Working with first-time actors', 'Budgeting', 'Festival strategy'],
    about:
      'Directs intimate dramas about family and work. Produces through his own company and mentors new crew.',
    languages: ['English', 'Twi'],
    credits: [
      { title: 'Two Chairs', role: 'Director', year: 2027, format: 'Short film' },
      { title: 'The Long Shift', role: 'Director', year: 2025, format: 'Short film' },
      { title: 'Market Day', role: 'Producer', year: 2023, format: 'Documentary' },
    ],
    portfolio: [
      {
        id: 'pf-kofi-1',
        title: 'Director reel',
        kind: 'video',
        alt: 'Three-minute reel of scenes from two short dramas',
      },
    ],
    restrictedPortfolioCount: 1,
  }),
  p({
    id: 'mem-priya',
    name: 'Priya Shah',
    headline: 'Dancer and choreographer',
    primaryDiscipline: 'dancer',
    disciplines: ['dancer', 'choreographer'],
    location: 'Bristol',
    availability: 'available',
    experience: 'established',
    verified: false,
    skills: ['Contemporary', 'Kathak', 'Ballroom', 'Movement direction'],
    about:
      'Performs and choreographs for screen and stage. Leads a twelve-dancer company and coaches actors in movement.',
    languages: ['English', 'Gujarati'],
    credits: [
      { title: 'Gold Thread', role: 'Choreographer', year: 2026, format: 'Music video' },
      { title: 'Ballroom', role: 'Featured dancer', year: 2025, format: 'TV drama' },
    ],
    portfolio: [
      {
        id: 'pf-priya-1',
        title: 'Rehearsal: one take',
        kind: 'video',
        alt: 'Twelve dancers rehearse a synchronised routine in one unbroken take',
      },
      {
        id: 'pf-priya-2',
        title: 'Performance stills',
        kind: 'image',
        alt: 'A dancer mid-leap on a dark stage under a single spotlight',
      },
    ],
    restrictedPortfolioCount: 0,
  }),
  p({
    id: 'mem-tomas',
    name: 'Tomás Barros',
    headline: 'Cinematographer',
    primaryDiscipline: 'cinematographer',
    disciplines: ['cinematographer', 'gaffer'],
    location: 'Cardiff',
    availability: 'available',
    experience: 'established',
    verified: false,
    skills: ['Anamorphic', 'Available light', 'Documentary', 'Colour pipeline'],
    about:
      'Shoots drama and music video with a naturalistic eye. Owns a vintage anamorphic set and a compact lighting kit.',
    languages: ['English', 'Portuguese', 'Welsh'],
    credits: [
      { title: 'Neon Rain', role: 'Director of photography', year: 2026, format: 'Music video' },
      {
        title: 'The Long Shift',
        role: 'Director of photography',
        year: 2025,
        format: 'Short film',
      },
    ],
    portfolio: [
      {
        id: 'pf-tomas-1',
        title: 'Night exteriors',
        kind: 'image',
        alt: 'A rain-soaked street at night with neon reflections',
      },
      {
        id: 'pf-tomas-2',
        title: 'Cinematography reel',
        kind: 'video',
        alt: 'Two-minute reel of drama and music video work',
      },
    ],
    restrictedPortfolioCount: 1,
  }),
  p({
    id: 'mem-nadia',
    name: 'Nadia Rahman',
    headline: 'Editor',
    primaryDiscipline: 'editor',
    disciplines: ['editor', 'vfx_artist'],
    location: 'Manchester',
    availability: 'available',
    experience: 'veteran',
    verified: false,
    skills: ['Drama editing', 'Documentary structure', 'Assembly to lock', 'Compositing'],
    about:
      'Twenty years cutting drama and documentary. Known for calm cutting rooms and fast assemblies.',
    languages: ['English', 'Bengali'],
    credits: [
      { title: 'Paper Lanterns', role: 'Editor', year: 2026, format: 'Feature film' },
      { title: 'Northern Line', role: 'Editor', year: 2024, format: 'Documentary' },
      { title: 'Harbour', role: 'Editor', year: 2021, format: 'TV drama' },
    ],
    portfolio: [
      {
        id: 'pf-nadia-1',
        title: 'Editing reel',
        kind: 'video',
        alt: 'Four-minute reel of drama and documentary sequences',
      },
    ],
    restrictedPortfolioCount: 0,
  }),
  p({
    id: 'mem-jordan',
    name: 'Jordan Mensah',
    headline: 'Actor and comedian',
    primaryDiscipline: 'actor',
    disciplines: ['actor', 'comedian'],
    location: 'London',
    availability: 'limited',
    experience: 'emerging',
    verified: false,
    skills: ['Comedy', 'Improvisation', 'Sketch writing', 'Hosting'],
    about: 'Comic actor and stand-up. Writes and performs sketch, and hosts live industry events.',
    languages: ['English'],
    credits: [{ title: 'Late Shift', role: 'Series regular', year: 2026, format: 'Web series' }],
    portfolio: [
      {
        id: 'pf-jordan-1',
        title: 'Stand-up set',
        kind: 'video',
        alt: 'Five-minute stand-up set filmed at a small club',
      },
    ],
    restrictedPortfolioCount: 1,
  }),
  p({
    id: 'mem-elif',
    name: 'Elif Kaya',
    headline: 'Vocalist and songwriter',
    primaryDiscipline: 'vocalist',
    disciplines: ['vocalist', 'musician'],
    location: 'Leeds',
    availability: 'available',
    experience: 'emerging',
    verified: false,
    skills: ['Session vocals', 'Topline writing', 'Piano', 'Harmony arrangement'],
    about:
      'Session vocalist and songwriter. Records from a home studio and sings in English and Turkish.',
    languages: ['English', 'Turkish'],
    credits: [{ title: 'Gold Thread', role: 'Featured vocalist', year: 2026, format: 'Single' }],
    portfolio: [
      {
        id: 'pf-elif-1',
        title: 'Vocal showreel',
        kind: 'audio',
        alt: 'Three-minute montage of pop, soul and folk vocals',
      },
    ],
    restrictedPortfolioCount: 2,
  }),
  p({
    id: 'mem-sam',
    name: 'Sam Whitfield',
    headline: 'Producer',
    primaryDiscipline: 'producer',
    disciplines: ['producer', 'assistant_director'],
    location: 'Manchester',
    availability: 'unavailable',
    experience: 'veteran',
    verified: false,
    skills: ['Financing', 'Co-productions', 'Scheduling', 'Delivery'],
    about:
      'Independent producer of features and high-end TV. Currently in production until the summer.',
    languages: ['English', 'French'],
    credits: [
      { title: 'Salt Road', role: 'Producer', year: 2027, format: 'Feature film' },
      { title: 'Harbour', role: 'Line producer', year: 2021, format: 'TV drama' },
    ],
    portfolio: [],
    restrictedPortfolioCount: 1,
  }),
  p({
    id: 'mem-grace',
    name: 'Grace Adeyemi',
    headline: 'Costume designer',
    primaryDiscipline: 'costume_designer',
    disciplines: ['costume_designer', 'makeup_artist'],
    location: 'London',
    availability: 'available',
    experience: 'established',
    verified: false,
    skills: ['Period costume', 'Breakdown', 'Budget builds', 'Fittings'],
    about:
      'Designs costume for period and contemporary drama, with a workshop for builds and breakdown.',
    languages: ['English', 'Yoruba'],
    credits: [
      { title: 'Ballroom', role: 'Costume designer', year: 2025, format: 'TV drama' },
      { title: 'Small Hours', role: 'Costume designer', year: 2024, format: 'Short film' },
    ],
    portfolio: [
      {
        id: 'pf-grace-1',
        title: 'Period ballroom looks',
        kind: 'image',
        alt: 'Six sketches of 1920s ballroom costumes with fabric swatches',
      },
    ],
    restrictedPortfolioCount: 0,
  }),
  p({
    id: 'mem-owen',
    name: 'Owen Price',
    headline: 'Sound recordist and sound designer',
    primaryDiscipline: 'sound_recordist',
    disciplines: ['sound_recordist', 'sound_designer'],
    location: 'Cardiff',
    availability: 'limited',
    experience: 'established',
    verified: false,
    skills: ['Location sound', 'Radio mics', 'Foley', 'Dialogue edit'],
    about:
      'Records on location and designs sound in post. Carries a full drama kit for crews of any size.',
    languages: ['English', 'Welsh'],
    credits: [
      { title: 'Low Tide', role: 'Sound recordist', year: 2026, format: 'Short film' },
      { title: 'Market Day', role: 'Sound designer', year: 2023, format: 'Documentary' },
    ],
    portfolio: [
      {
        id: 'pf-owen-1',
        title: 'Sound design sample',
        kind: 'audio',
        alt: 'Two-minute before-and-after sound design comparison',
      },
    ],
    restrictedPortfolioCount: 0,
  }),
  p({
    id: 'mem-hana',
    name: 'Hana Sato',
    headline: 'Production designer',
    primaryDiscipline: 'production_designer',
    disciplines: ['production_designer'],
    location: 'Glasgow',
    availability: 'available',
    experience: 'emerging',
    verified: false,
    skills: ['Set design', 'Location dressing', 'Concept art', 'Prop sourcing'],
    about:
      'Designs sets and dresses locations for shorts and commercials. Trained in architecture.',
    languages: ['English', 'Japanese'],
    credits: [
      { title: 'Two Chairs', role: 'Production designer', year: 2027, format: 'Short film' },
    ],
    portfolio: [
      {
        id: 'pf-hana-1',
        title: 'Barbershop set concept',
        kind: 'image',
        alt: 'Concept painting of a small barbershop interior in warm light',
      },
    ],
    restrictedPortfolioCount: 1,
  }),
  p({
    id: 'mem-marcus',
    name: 'Marcus Bell',
    headline: 'Casting director',
    primaryDiscipline: 'casting_director',
    disciplines: ['casting_director'],
    location: 'London',
    availability: 'limited',
    experience: 'veteran',
    verified: true,
    skills: ['Feature casting', 'Street casting', 'Chemistry reads', 'Self-tape review'],
    about:
      'Casting director at Harbor Lane Casting. Casts features and returning drama, with a focus on new talent.',
    languages: ['English'],
    credits: [
      { title: 'Salt Road', role: 'Casting director', year: 2027, format: 'Feature film' },
      { title: 'Harbour', role: 'Casting director', year: 2021, format: 'TV drama' },
    ],
    portfolio: [],
    restrictedPortfolioCount: 0,
  }),
  p({
    id: 'mem-isla',
    name: 'Isla Fraser',
    headline: 'Talent agent',
    primaryDiscipline: 'talent_agent',
    disciplines: ['talent_agent', 'publicist'],
    location: 'Glasgow',
    availability: 'available',
    experience: 'established',
    verified: true,
    skills: ['Actor representation', 'Contract negotiation', 'Career planning'],
    about:
      'Represents actors and voice artists across Scotland and the north of England at Bluecoat Talent.',
    languages: ['English', 'Gaelic'],
    credits: [],
    portfolio: [],
    restrictedPortfolioCount: 0,
  }),
  p({
    id: 'mem-ravi',
    name: 'Ravi Menon',
    headline: 'Stunt performer and fight coordinator',
    primaryDiscipline: 'stunt_performer',
    disciplines: ['stunt_performer', 'actor'],
    location: 'Birmingham',
    availability: 'available',
    experience: 'established',
    verified: false,
    skills: ['Fight choreography', 'High falls', 'Driving', 'Wire work'],
    about:
      'Stunt performer and fight coordinator for drama and action. Safety-first, with full register membership.',
    languages: ['English', 'Malayalam', 'Hindi'],
    credits: [
      { title: 'Paper Lanterns', role: 'Fight coordinator', year: 2026, format: 'Feature film' },
    ],
    portfolio: [
      {
        id: 'pf-ravi-1',
        title: 'Stunt reel',
        kind: 'video',
        alt: 'Ninety-second reel of fight sequences and falls',
      },
    ],
    restrictedPortfolioCount: 0,
  }),
];

const project = (item: Omit<ProjectSummary, 'type' | 'synthetic'>): ProjectSummary => ({
  type: 'project',
  ...item,
  synthetic: true,
});
export const DEMO_PROJECTS: readonly ProjectSummary[] = [
  project({
    id: 'proj-salt-road',
    title: 'Salt Road',
    format: 'Feature film',
    stage: 'Pre-production',
    logline:
      'A lighthouse keeper’s daughter returns to the coast to settle a debt her father never mentioned.',
    ownerName: 'Northlight Pictures',
    location: 'Manchester',
    seeking: ['actor', 'assistant_director', 'costume_designer'],
  }),
  project({
    id: 'proj-two-chairs',
    title: 'Two Chairs',
    format: 'Short film',
    stage: 'Development',
    logline: 'Two brothers inherit a barbershop and one last week of customers.',
    ownerName: 'Kofi Asante',
    location: 'Birmingham',
    seeking: ['composer', 'editor'],
  }),
  project({
    id: 'proj-crossing',
    title: 'The Crossing',
    format: 'Limited series',
    stage: 'Development',
    logline: 'A ferry route in the Hebrides becomes the centre of a missing-person case.',
    ownerName: 'Lena Park',
    location: 'Glasgow',
    seeking: ['screenwriter', 'producer'],
  }),
  project({
    id: 'proj-gold-thread',
    title: 'Gold Thread',
    format: 'Music video',
    stage: 'Post-production',
    logline: 'A one-take dance piece set in a textile mill.',
    ownerName: 'Ridgeway Sound',
    location: 'Bristol',
    seeking: ['vfx_artist'],
  }),
  project({
    id: 'proj-paper-lanterns',
    title: 'Paper Lanterns',
    format: 'Feature film',
    stage: 'Released',
    logline: 'Three generations run a takeaway through one difficult winter.',
    ownerName: 'Northlight Pictures',
    location: 'Manchester',
    seeking: [],
  }),
  project({
    id: 'proj-late-shift',
    title: 'Late Shift',
    format: 'Web series',
    stage: 'Production',
    logline: 'Night workers at a motorway service station get through it with jokes.',
    ownerName: 'Jordan Mensah',
    location: 'London',
    seeking: ['sound_recordist', 'editor'],
  }),
];

const org = (item: Omit<OrganizationSummary, 'type' | 'synthetic'>): OrganizationSummary => ({
  type: 'organization',
  ...item,
  synthetic: true,
});
export const DEMO_ORGANIZATIONS: readonly OrganizationSummary[] = [
  org({
    id: 'org-harbor-lane',
    name: 'Harbor Lane Casting',
    kind: 'Casting company',
    location: 'London',
    about: 'Casts features and returning drama, with open calls for new talent.',
    verified: true,
    openOpportunities: 3,
  }),
  org({
    id: 'org-northlight',
    name: 'Northlight Pictures',
    kind: 'Studio',
    location: 'Manchester',
    about: 'Independent studio producing northern stories for cinema and television.',
    verified: true,
    openOpportunities: 1,
  }),
  org({
    id: 'org-ridgeway',
    name: 'Ridgeway Sound',
    kind: 'Music label',
    location: 'Bristol',
    about: 'Label and sync catalogue placing independent music in film and TV.',
    verified: true,
    openOpportunities: 1,
  }),
  org({
    id: 'org-story-foundry',
    name: 'Story Foundry Lab',
    kind: 'Development programme',
    location: 'Glasgow',
    about: 'Mentorship and workshops for first-time screenwriters.',
    verified: true,
    openOpportunities: 1,
  }),
  org({
    id: 'org-bluecoat',
    name: 'Bluecoat Talent',
    kind: 'Talent agency',
    location: 'Glasgow',
    about: 'Represents actors and voice artists across Scotland and the north.',
    verified: false,
    openOpportunities: 0,
  }),
  org({
    id: 'org-asante-films',
    name: 'Asante Films',
    kind: 'Production company',
    location: 'Birmingham',
    about: 'Small production company making shorts and documentaries.',
    verified: false,
    openOpportunities: 0,
  }),
];

interface ProjectExtra {
  owner: ProjectDetail['owner'];
  synopsis: string;
  team: ProjectDetail['team'];
  materials: ProjectDetail['materials'];
  /** Listing ids from demo/opportunities.ts attached to this project. */
  listingIds: readonly string[];
}

const personOwner = (id: string) => ({
  type: 'person' as const,
  id,
  name: DEMO_PEOPLE.find((person) => person.id === id)!.name,
});
const orgOwner = (id: string) => ({
  type: 'organization' as const,
  id,
  name: DEMO_ORGANIZATIONS.find((organization) => organization.id === id)!.name,
});
const member = (id: string, role: string) => ({
  name: DEMO_PEOPLE.find((person) => person.id === id)!.name,
  role,
  profileId: id,
});

/** What each invented project adds to its summary. Keyed by project id. */
export const DEMO_PROJECT_EXTRAS: Readonly<Record<string, ProjectExtra>> = {
  'proj-salt-road': {
    owner: orgOwner('org-northlight'),
    synopsis:
      'Mara comes home for a funeral and finds the lighthouse mortgaged to a man nobody in the village will name. Shooting on the north-east coast over six weeks.',
    team: [
      { name: 'Northlight Pictures', role: 'Production company', profileId: null },
      member('mem-diego', 'Composer'),
    ],
    materials: [
      { label: 'One-page synopsis', access: 'public' },
      { label: 'Shooting script', access: 'on_request' },
      { label: 'Casting breakdown', access: 'on_request' },
    ],
    listingIds: ['opp-salt-road-mara'],
  },
  'proj-two-chairs': {
    owner: personOwner('mem-kofi'),
    synopsis:
      'A ten-minute two-hander set over one week in a Birmingham barbershop, shot in a single location.',
    team: [member('mem-kofi', 'Writer and director')],
    materials: [
      { label: 'Logline and one-page outline', access: 'public' },
      { label: 'Script', access: 'on_request' },
    ],
    listingIds: ['opp-asante-two-chairs'],
  },
  'proj-crossing': {
    owner: personOwner('mem-lena'),
    synopsis:
      'A six-part series about a ferry crew on the last winter of a route that is about to close.',
    team: [member('mem-lena', 'Writer')],
    materials: [
      { label: 'Series outline', access: 'on_request' },
      { label: 'Pilot script', access: 'on_request' },
    ],
    listingIds: [],
  },
  'proj-gold-thread': {
    owner: orgOwner('org-ridgeway'),
    synopsis: 'An album of songs written with textile workers, recorded live over two weekends.',
    team: [{ name: 'Ridgeway Sound', role: 'Producer', profileId: null }],
    materials: [{ label: 'Two demo recordings', access: 'public' }],
    listingIds: ['opp-ridgeway-session-vocalist'],
  },
  'proj-paper-lanterns': {
    owner: orgOwner('org-northlight'),
    synopsis:
      'A family animation about a girl who repairs the lanterns for her town’s river festival.',
    team: [{ name: 'Northlight Pictures', role: 'Production company', profileId: null }],
    materials: [],
    listingIds: [],
  },
  'proj-late-shift': {
    owner: personOwner('mem-jordan'),
    synopsis: 'A documentary following three night-bus drivers through one winter.',
    team: [member('mem-jordan', 'Director')],
    materials: [{ label: 'Teaser description', access: 'public' }],
    listingIds: [],
  },
};
