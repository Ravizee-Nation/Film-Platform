// SYNTHETIC DEMONSTRATION CONTENT. A fictional approved partner's view of fictional
// projects, and a fictional owner's view of requests. There are no amounts, terms or
// offers here, and there must never be: a test runs every payload against
// INVESTMENT_OFFER_PATTERN. Served only when DEMO_CONTENT is on (never in production).
import type { InvestorOverview, InvestorProject, PitchProject, PitchRequests } from '@film/domain';
import { DEMO_PROJECTS } from './directory';

const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
const day = (now: Date, days: number) =>
  new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10);

export const DEMO_INVESTOR = { name: 'Priya Nair', organization: 'Kestrel Screen Partners' };

type Pitch = {
  openTo: PitchProject['openTo'];
  access: (now: Date) => PitchProject['access'];
  saved: boolean;
  summary: string;
  team: InvestorProject['team'];
  documents: (now: Date) => NonNullable<InvestorProject['room']>['documents'];
};

/** Only projects whose owners opened them to partners appear here. */
const PITCHES: Record<string, Pitch> = {
  'proj-crossing': {
    openTo: ['Co-production partner', 'Financing partner'],
    access: (now) => ({ state: 'granted', expiresOn: day(now, 21) }),
    saved: true,
    summary:
      'A six-part crime drama set on a Hebridean ferry route. The pilot script and series outline are complete and a director is attached. The team is looking for partners to take it into pre-production.',
    team: [
      { name: 'Lena Park', role: 'Writer and creator' },
      { name: 'Jordan Blake', role: 'Director' },
    ],
    documents: (now) => [
      {
        id: 'doc-deck',
        label: 'Series pitch deck',
        kind: 'Pitch deck',
        pages: 18,
        addedOn: day(now, -30),
      },
      {
        id: 'doc-outline',
        label: 'Series outline',
        kind: 'Treatment',
        pages: 12,
        addedOn: day(now, -30),
      },
      { id: 'doc-pilot', label: 'Pilot script', kind: 'Script', pages: 58, addedOn: day(now, -12) },
      {
        id: 'doc-team',
        label: 'Key team biographies',
        kind: 'Team biographies',
        pages: 4,
        addedOn: day(now, -30),
      },
    ],
  },
  'proj-salt-road': {
    openTo: ['Distribution partner', 'Sponsor'],
    access: () => ({ state: 'requested' }),
    saved: true,
    summary:
      'A feature film in pre-production, shooting on location next spring. Casting is under way. The producers are speaking to distribution and brand partners.',
    team: [{ name: 'Northlight Pictures', role: 'Production company' }],
    documents: (now) => [
      {
        id: 'doc-deck',
        label: 'Film pitch deck',
        kind: 'Pitch deck',
        pages: 22,
        addedOn: day(now, -40),
      },
      {
        id: 'doc-schedule',
        label: 'Outline schedule',
        kind: 'Schedule',
        pages: 3,
        addedOn: day(now, -9),
      },
    ],
  },
  'proj-two-chairs': {
    openTo: ['Financing partner'],
    access: () => ({ state: 'none' }),
    saved: false,
    summary:
      'A short film in development about two brothers and a barbershop. The script is complete and the team is assembling its crew.',
    team: [{ name: 'Kofi Asante', role: 'Writer and director' }],
    documents: (now) => [
      {
        id: 'doc-deck',
        label: 'Short film pitch deck',
        kind: 'Pitch deck',
        pages: 9,
        addedOn: day(now, -15),
      },
    ],
  },
  'proj-late-shift': {
    openTo: ['Sponsor'],
    access: () => ({ state: 'declined' }),
    saved: false,
    summary:
      'A web series in production, set among night workers at a motorway service station. The first episodes are shot.',
    team: [{ name: 'Ridgeway Films', role: 'Production company' }],
    documents: (now) => [
      {
        id: 'doc-deck',
        label: 'Series pitch deck',
        kind: 'Pitch deck',
        pages: 11,
        addedOn: day(now, -50),
      },
    ],
  },
};

function pitchProject(id: string, now: Date): PitchProject | null {
  const project = DEMO_PROJECTS.find((candidate) => candidate.id === id);
  const pitch = PITCHES[id];
  if (!project || !pitch) return null;
  const { title, format, stage, logline, ownerName, location } = project;
  return {
    id,
    title,
    format,
    stage,
    logline,
    ownerName,
    location,
    openTo: pitch.openTo,
    access: pitch.access(now),
    saved: pitch.saved,
  };
}

export function demoInvestorOverview(now: Date): InvestorOverview {
  const projects = Object.keys(PITCHES).map((id) => pitchProject(id, now)!);
  const title = (id: string) => projects.find((project) => project.id === id)!.title;
  return {
    viewer: DEMO_INVESTOR,
    status: { state: 'approved', decidedAt: ago(now, 24 * 60) },
    projects,
    requests: [
      {
        id: 'req-crossing',
        projectId: 'proj-crossing',
        projectTitle: title('proj-crossing'),
        status: 'granted',
        requestedAt: ago(now, 24 * 9),
        decidedAt: ago(now, 24 * 7),
        reply: 'Happy for you to read the deck and the pilot. Access is open for four weeks.',
      },
      {
        id: 'req-salt-road',
        projectId: 'proj-salt-road',
        projectTitle: title('proj-salt-road'),
        status: 'requested',
        requestedAt: ago(now, 30),
      },
      {
        id: 'req-late-shift',
        projectId: 'proj-late-shift',
        projectTitle: title('proj-late-shift'),
        status: 'declined',
        requestedAt: ago(now, 24 * 20),
        decidedAt: ago(now, 24 * 18),
      },
    ],
    introductions: [
      {
        id: 'intro-crossing',
        projectId: 'proj-crossing',
        projectTitle: title('proj-crossing'),
        to: 'Lena Park',
        status: 'accepted',
        requestedAt: ago(now, 24 * 3),
        followUp: 'Call arranged for next week. Read the pilot first.',
      },
    ],
    demo: true,
  };
}

/** One project as the fictional partner may see it. The room is absent unless access is open. */
export function demoInvestorProject(id: string, now: Date): InvestorProject | null {
  const project = pitchProject(id, now);
  const pitch = PITCHES[id];
  if (!project || !pitch) return null;
  const today = now.toISOString().slice(0, 10);
  const open =
    project.access.state === 'granted' &&
    (!project.access.expiresOn || project.access.expiresOn >= today);
  return {
    project,
    summary: pitch.summary,
    team: pitch.team,
    room: open ? { documents: pitch.documents(now) } : null,
    demo: true,
  };
}

/** The owner's side: requests to read the pitch for a fictional member's project. */
export function demoPitchRequests(now: Date): PitchRequests {
  return {
    viewer: { name: 'Lena Park' },
    project: { id: 'proj-crossing', title: 'The Crossing' },
    requests: [
      {
        id: 'pr-1',
        from: { ...DEMO_INVESTOR, agencyApproved: true },
        status: 'granted',
        requestedAt: ago(now, 24 * 9),
        message: 'We co-produce returning drama and would like to read the pilot and the outline.',
        expiresOn: day(now, 21),
      },
      {
        id: 'pr-2',
        from: { name: 'Marcus Hale', organization: 'Longshore Media', agencyApproved: true },
        status: 'requested',
        requestedAt: ago(now, 20),
        message: 'Interested in the series for our drama slate. Could we see the deck?',
      },
      {
        id: 'pr-3',
        from: { name: 'Noor Haddad', organization: 'Atlas Brand Studio', agencyApproved: true },
        status: 'declined',
        requestedAt: ago(now, 24 * 25),
        message: 'We place brands in drama series and would like to see the outline.',
      },
    ],
    demo: true,
  };
}
