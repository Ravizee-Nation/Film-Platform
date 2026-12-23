// SYNTHETIC DEMONSTRATION CONTENT. One fictional member's applications to the invented
// listings in demo/opportunities.ts, as that member would see them. Nothing here was
// sent by a real person. Served only when DEMO_CONTENT is on (never in production).
import {
  myApplicationStatusMeaning,
  type MyApplicationDetail,
  type MyApplicationStatus,
  type MyApplicationSummary,
} from '@film/domain';
import { DEMO_VIEWER } from './messaging';
import { demoOpportunities } from './opportunities';

interface Sample {
  id: string;
  reference: string;
  listingId: string;
  status: MyApplicationStatus;
  /** Hours before now: when it was sent, then each later step. */
  sentHoursAgo: number;
  openedHoursAgo?: number;
  decidedHoursAgo?: number;
  note: string;
}

const SAMPLES: readonly Sample[] = [
  {
    id: 'app-regional-stories',
    reference: 'RN-7K2M-4410',
    listingId: 'opp-northlight-regional-stories',
    status: 'shortlisted',
    sentHoursAgo: 190,
    openedHoursAgo: 120,
    decidedHoursAgo: 20,
    note: 'The story is a six-part series set on the north-east coast.',
  },
  {
    id: 'app-shorts-prize',
    reference: 'RN-3QH8-2207',
    listingId: 'opp-northlight-shorts-prize',
    status: 'in_review',
    sentHoursAgo: 96,
    openedHoursAgo: 30,
    note: '',
  },
  {
    id: 'app-foundry-mentor',
    reference: 'RN-9D4T-8153',
    listingId: 'opp-foundry-mentor',
    status: 'sent',
    sentHoursAgo: 6,
    note: 'I can do weekday evenings.',
  },
  {
    id: 'app-two-chairs',
    reference: 'RN-5W1C-6032',
    listingId: 'opp-asante-two-chairs',
    status: 'not_selected',
    sentHoursAgo: 400,
    openedHoursAgo: 330,
    decidedHoursAgo: 250,
    note: '',
  },
  {
    id: 'app-harbor-voices',
    reference: 'RN-2B6N-1975',
    listingId: 'opp-harbor-voices-closed',
    status: 'withdrawn',
    sentHoursAgo: 700,
    decidedHoursAgo: 640,
    note: '',
  },
];

const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

function build(sample: Sample, now: Date): MyApplicationDetail | undefined {
  const listing = demoOpportunities(now).find((candidate) => candidate.id === sample.listingId);
  if (!listing) return undefined;
  const organization = listing.organization.name;
  const sentAt = ago(now, sample.sentHoursAgo);
  const timeline = [
    {
      at: sentAt,
      title: 'You sent your application',
      detail: `Receipt ${sample.reference}. ${organization} can open what you sent, and nothing else.`,
    },
  ];
  if (sample.openedHoursAgo !== undefined) {
    timeline.push({
      at: ago(now, sample.openedHoursAgo),
      title: `${organization} opened it`,
      detail: myApplicationStatusMeaning.in_review,
    });
  }
  if (sample.decidedHoursAgo !== undefined && sample.status !== 'in_review') {
    timeline.push({
      at: ago(now, sample.decidedHoursAgo),
      title:
        sample.status === 'shortlisted'
          ? 'You were shortlisted'
          : sample.status === 'withdrawn'
            ? 'You withdrew your application'
            : `${organization} closed your application`,
      detail: myApplicationStatusMeaning[sample.status],
    });
  }
  const application: MyApplicationSummary = {
    id: sample.id,
    reference: sample.reference,
    listing: {
      id: listing.id,
      title: listing.title,
      kind: listing.kind,
      organizationName: organization,
      organizationVerified: listing.organization.verified,
    },
    status: sample.status,
    sentAt,
    updatedAt: timeline.at(-1)!.at,
    synthetic: true,
  };
  return {
    viewer: DEMO_VIEWER,
    application,
    // The sample member sent everything that was required.
    materials: listing.materials
      .filter((material) => material.required)
      .map(({ label, kind, originalWork }) => ({ label, kind, originalWork })),
    answers: listing.questions
      .filter((question) => question.required)
      .map((question) => ({
        question: question.label,
        answer: question.type === 'yes_no' ? 'Yes' : 'Answered in the application.',
      })),
    note: sample.note,
    rightsNotice: listing.rightsNotice,
    timeline,
    demo: true,
  };
}

/** Every sample application in full, most recently updated first. */
export function demoMyApplications(now: Date): MyApplicationDetail[] {
  return SAMPLES.map((sample) => build(sample, now))
    .filter((detail): detail is MyApplicationDetail => detail !== undefined)
    .sort((a, b) => b.application.updatedAt.localeCompare(a.application.updatedAt));
}
