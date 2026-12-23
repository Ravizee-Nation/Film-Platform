// SYNTHETIC DEMONSTRATION CONTENT. Who can open one fictional member's work, and who
// has asked to. The application shares are derived from demo/my-applications.ts so the
// two screens always agree. Served only when DEMO_CONTENT is on (never in production).
import {
  isOpenApplication,
  type AccessRequest,
  type Share,
  type StudioSharing,
} from '@film/domain';
import { DEMO_ORGANIZATIONS, DEMO_PEOPLE } from './directory';
import { DEMO_VIEWER } from './messaging';
import { demoMyApplications } from './my-applications';
import { demoOpportunities } from './opportunities';

const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
const organization = (id: string) => {
  const found = DEMO_ORGANIZATIONS.find((candidate) => candidate.id === id)!;
  return { name: found.name, kind: 'organization' as const, verified: found.verified, id };
};
const person = (id: string) => {
  const found = DEMO_PEOPLE.find((candidate) => candidate.id === id)!;
  return { name: found.name, kind: 'person' as const, verified: found.verified, id };
};

function requests(now: Date): AccessRequest[] {
  return [
    {
      id: 'req-northlight-salt-road',
      requester: organization('org-northlight'),
      work: { title: 'Salt Road', kind: 'screenplay' },
      message: 'We read your one-page synopsis and would like to read the full draft.',
      requestedAt: ago(now, 5),
      status: 'pending',
      decidedAt: null,
    },
    {
      id: 'req-kofi-small-hours',
      requester: person('mem-kofi'),
      work: { title: 'Small Hours', kind: 'script' },
      message: 'I am putting together a shorts programme and would like to read this.',
      requestedAt: ago(now, 320),
      status: 'approved',
      decidedAt: ago(now, 300),
    },
    {
      id: 'req-bluecoat-salt-road',
      requester: organization('org-bluecoat'),
      work: { title: 'Salt Road', kind: 'screenplay' },
      message: 'Could we see the script for a client?',
      requestedAt: ago(now, 520),
      status: 'declined',
      decidedAt: ago(now, 500),
    },
  ];
}

/** One fictional member's shares and requests, newest first. */
export function demoSharing(now: Date): StudioSharing {
  const listings = demoOpportunities(now);
  const fromApplications: Share[] = demoMyApplications(now).flatMap((detail) => {
    const items = detail.materials
      .filter((material) => material.originalWork)
      .map((material) => material.label);
    const listing = listings.find((candidate) => candidate.id === detail.application.listing.id);
    if (items.length === 0 || !listing) return [];
    const open = isOpenApplication(detail.application.status);
    return [
      {
        id: `share-${detail.application.id}`,
        recipient: {
          name: listing.organization.name,
          kind: 'organization' as const,
          verified: listing.organization.verified,
          id: listing.organization.id,
        },
        items,
        reason: 'application' as const,
        context: listing.title,
        applicationId: detail.application.id,
        grantedAt: detail.application.sentAt,
        status: open ? ('active' as const) : ('ended' as const),
        endedAt: open ? null : detail.application.updatedAt,
        endedReason: open
          ? null
          : detail.application.status === 'withdrawn'
            ? 'You withdrew the application.'
            : 'The application was closed.',
      },
    ];
  });
  const allRequests = requests(now);
  const fromRequests: Share[] = allRequests
    .filter((request) => request.status === 'approved')
    .map((request) => ({
      id: `share-${request.id}`,
      recipient: request.requester,
      items: [request.work.title],
      reason: 'access_request' as const,
      context: 'They asked to read it',
      applicationId: null,
      grantedAt: request.decidedAt!,
      status: 'active' as const,
      endedAt: null,
      endedReason: null,
    }));
  return {
    viewer: DEMO_VIEWER,
    shares: [...fromApplications, ...fromRequests].sort((a, b) =>
      b.grantedAt.localeCompare(a.grantedAt),
    ),
    requests: allRequests.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
    demo: true,
  };
}
