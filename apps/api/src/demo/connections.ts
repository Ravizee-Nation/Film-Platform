// SYNTHETIC DEMONSTRATION CONTENT. A fictional member's connections, built from the
// same fictional people and organizations Discover shows, so every name opens a real
// sample profile. Served only when DEMO_CONTENT is on (never in production).
import type { ConnectionsOverview } from '@film/domain';
import { DEMO_ORGANIZATIONS, DEMO_PEOPLE } from './directory';

const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

function person(id: string) {
  const found = DEMO_PEOPLE.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`demo person ${id} is missing`);
  const { name, headline, primaryDiscipline, location } = found;
  return { id, name, headline, primaryDiscipline, location };
}
function organization(id: string) {
  const found = DEMO_ORGANIZATIONS.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`demo organization ${id} is missing`);
  return { kind: 'organization' as const, id, name: found.name, detail: found.location };
}

export function demoConnections(now: Date): ConnectionsOverview {
  return {
    viewer: { name: 'Lena Park', profileId: 'mem-lena' },
    connections: [
      { ...person('mem-kofi'), connectedAt: ago(now, 24 * 200) },
      { ...person('mem-nadia'), connectedAt: ago(now, 24 * 90) },
      { ...person('mem-diego'), connectedAt: ago(now, 24 * 12) },
    ],
    incoming: [
      {
        ...person('mem-tomas'),
        requestedAt: ago(now, 30),
        note: 'We met at the Glasgow shorts night. I would like to read the pilot when it is ready.',
        mutualConnections: 2,
      },
      { ...person('mem-jordan'), requestedAt: ago(now, 24 * 6), mutualConnections: 1 },
    ],
    outgoing: [{ ...person('mem-amara'), requestedAt: ago(now, 24 * 3) }],
    following: [
      organization('org-northlight'),
      organization('org-story-foundry'),
      {
        kind: 'person',
        id: 'mem-priya',
        name: person('mem-priya').name,
        detail: person('mem-priya').headline,
      },
    ],
    followerCount: 38,
    demo: true,
  };
}
