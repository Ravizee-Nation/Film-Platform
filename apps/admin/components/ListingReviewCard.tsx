'use client';

import type { ListingReviewCase } from '@film/contracts';
import {
  approvalBlocker,
  listingDecisions,
  listingReviewStatusLabels,
  waitingAgainstTarget,
} from '@film/domain';
import { CaseCard, decidedBy, type DecideAction } from './CaseCard';

const tones = { approved: 'ok', changes_requested: 'warn', rejected: 'bad' } as const;

/** One partner listing awaiting agency approval, as the partner wrote it. */
export function ListingReviewCard({
  item,
  now,
  targetHours,
  decide,
}: {
  item: ListingReviewCase;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  const blocker = approvalBlocker(item);
  // Approval is not offered for an unverified organization. The API refuses it as well.
  const options = listingDecisions
    .filter((decision) => !(blocker && decision.key === 'approve'))
    .map((decision) => ({ value: decision.key, label: decision.label }));
  return (
    <CaseCard
      id={item.id}
      title={item.listing.title}
      subtitle={`${item.listing.kind} · ${item.organization.name} · ${item.listing.location}`}
      waiting={waitingAgainstTarget(item.submittedAt, now, targetHours)}
      decided={
        item.status === 'pending'
          ? undefined
          : {
              label: decidedBy(listingReviewStatusLabels[item.status], item.decidedBy),
              tone: tones[item.status],
            }
      }
      checks={item.checks}
      options={options}
      hint="The organization sees this reason, so say what to change."
      blocked={blocker ?? undefined}
      decide={decide}
    >
      <p>{item.listing.summary}</p>
      <dl className="facts">
        <div>
          <dt>Pay</dt>
          <dd>{item.listing.pay}</dd>
        </div>
        <div>
          <dt>Organization</dt>
          <dd>{item.organization.verified ? 'Verified' : 'Not verified'}</dd>
        </div>
        <div>
          <dt>Sent by</dt>
          <dd>{item.submittedBy}</dd>
        </div>
      </dl>
    </CaseCard>
  );
}
