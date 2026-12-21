// SYNTHETIC DEMONSTRATION CONTENT. A fictional member's own Creator Studio, as that
// member would see it: it includes items that are not public. It is built from the
// same invented person Discover shows, so the public profile and the studio agree.
// Served only when DEMO_CONTENT is on (never in production).
import type { StudioDraft } from '@film/domain';
import { DEMO_PEOPLE } from './directory';

export const SAMPLE_STUDIO_PERSON_ID = 'mem-lena';

const person = DEMO_PEOPLE.find((candidate) => candidate.id === SAMPLE_STUDIO_PERSON_ID)!;

export const DEMO_STUDIO: StudioDraft = {
  version: 1,
  name: person.name,
  headline: person.headline,
  location: person.location,
  about: person.about,
  availability: person.availability,
  experience: person.experience,
  disciplines: [...person.disciplines],
  primaryDiscipline: person.primaryDiscipline,
  skills: [...person.skills],
  languages: [...person.languages],
  credits: person.credits.map((credit, index) => ({ id: `credit-${index + 1}`, ...credit })),
  portfolio: [
    ...person.portfolio.map((item) => ({
      id: item.id,
      title: item.title,
      kind: item.kind,
      description: item.alt,
      visibility: 'public' as const,
    })),
    {
      id: 'pf-lena-2',
      title: 'Table read: Salt Road, act one',
      kind: 'video',
      description: 'Recording of six actors reading the first act around a table',
      visibility: 'members',
    },
    {
      id: 'pf-lena-3',
      title: 'Script notes sample',
      kind: 'document',
      description: 'Four pages of anonymised notes on a feature draft',
      visibility: 'on_request',
    },
    {
      id: 'pf-lena-4',
      title: 'Series bible extract',
      kind: 'document',
      description: 'Character pages from the bible for a limited series',
      visibility: 'on_request',
    },
    {
      id: 'pf-lena-5',
      title: 'Headshot, studio',
      kind: 'image',
      description: 'Portrait against a plain grey background',
      visibility: 'private',
    },
  ],
  works: [
    {
      id: 'work-1',
      title: 'Salt Road',
      kind: 'screenplay',
      logline:
        'A ferry worker drives her estranged mother the length of the coast to scatter ashes neither of them wants to carry.',
      visibility: 'on_request',
    },
    {
      id: 'work-2',
      title: 'Small Hours',
      kind: 'script',
      logline:
        'Two night-shift cleaners find a wallet and disagree about what kind of people they are.',
      visibility: 'on_request',
    },
    {
      id: 'work-3',
      title: 'The Crossing: series treatment',
      kind: 'treatment',
      logline: 'Six episodes set on a single ferry route over one winter.',
      visibility: 'private',
    },
  ],
  sample: true,
};
