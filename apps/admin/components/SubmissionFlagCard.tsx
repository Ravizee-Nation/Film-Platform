'use client';

import type { SubmissionFlag } from '@film/contracts';
import {
  submissionFlagDecisions,
  submissionFlagLabel,
  submissionFlagStatusLabels,
  submissionFlagSummary,
  waitingAgainstTarget,
} from '@film/domain';
import { CaseCard, decidedBy, type DecideAction } from './CaseCard';

const OPTIONS = submissionFlagDecisions.map((item) => ({ value: item.key, label: item.label }));

/** One submission that needs a look. Facts about it only: staff never open the work. */
export function SubmissionFlagCard({
  item,
  now,
  targetHours,
  decide,
}: {
  item: SubmissionFlag;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  const { submission } = item;
  const seats =
    submission.seatsWithAccess === 0
      ? 'Nobody'
      : submission.seatsWithAccess === 1
        ? '1 seat holder'
        : `${submission.seatsWithAccess} seat holders`;
  return (
    <CaseCard
      id={item.id}
      title={submission.title}
      subtitle={`${submission.workType} · by ${submission.creator} · sent to ${submission.recipient}`}
      waiting={waitingAgainstTarget(item.raisedAt, now, targetHours)}
      decided={
        item.status === 'open'
          ? undefined
          : {
              label: decidedBy(submissionFlagStatusLabels[item.status], item.decidedBy),
              tone: item.status === 'access_ended' ? 'bad' : 'ok',
            }
      }
      options={OPTIONS}
      hint="The creator and the recipient are both told this reason."
      decide={decide}
    >
      <div>
        <h3 className="case__label">{submissionFlagLabel(item.kind)}</h3>
        <p>{submissionFlagSummary(item.kind)}</p>
        <p>{item.note}</p>
      </div>
      <dl className="facts">
        <div>
          <dt>Sent to listing</dt>
          <dd>{submission.listing}</dd>
        </div>
        <div>
          <dt>Sent</dt>
          <dd>{submission.sentAt.slice(0, 10)}</dd>
        </div>
        <div>
          <dt>Can open it now</dt>
          <dd>{seats}</dd>
        </div>
      </dl>
      <p className="muted small">You cannot open this work. Oversight is by these facts alone.</p>
    </CaseCard>
  );
}
