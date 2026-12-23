'use client';

import type { RightsComplaint } from '@film/contracts';
import {
  rightsCapacityLabel,
  rightsClaimLabel,
  rightsComplaintStatusLabels,
  rightsDecisions,
  rightsSubjectLabel,
  takedownBlocker,
  waitingAgainstTarget,
} from '@film/domain';
import { CaseCard, decidedBy, type DecideAction } from './CaseCard';

const tones = { removed: 'bad', info_requested: 'warn', rejected: 'ok' } as const;

/** One rights complaint: what is claimed, about which item, and by whom. */
export function RightsComplaintCard({
  item,
  now,
  targetHours,
  decide,
}: {
  item: RightsComplaint;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  const blocker = takedownBlocker(item);
  // A takedown is not offered on an unconfirmed complaint. The API refuses it as well.
  const options = rightsDecisions
    .filter((decision) => !(blocker && decision.key === 'remove'))
    .map((decision) => ({ value: decision.key, label: decision.label }));
  return (
    <CaseCard
      id={item.id}
      title={item.subject.label}
      subtitle={`${rightsClaimLabel(item.claimType)} · ${rightsSubjectLabel(item.subject.type)} · posted by ${item.subject.postedBy}`}
      waiting={waitingAgainstTarget(item.receivedAt, now, targetHours)}
      decided={
        item.status === 'open'
          ? undefined
          : {
              label: decidedBy(rightsComplaintStatusLabels[item.status], item.decidedBy),
              tone: tones[item.status],
            }
      }
      options={options}
      hint="Both the complainant and the person who posted the item are told this reason."
      blocked={blocker ?? undefined}
      decide={decide}
    >
      <dl className="facts">
        <div>
          <dt>Complaint from</dt>
          <dd>
            {item.complainant.name}, {rightsCapacityLabel(item.complainant.capacity)}
          </dd>
        </div>
        <div>
          <dt>Statement</dt>
          <dd>{item.complainant.statementConfirmed ? 'Confirmed' : 'Not confirmed'}</dd>
        </div>
      </dl>
      <div>
        <h3 className="case__label">What they say is theirs</h3>
        <p>{item.claimedWork}</p>
      </div>
      <div>
        <h3 className="case__label">What they say happened</h3>
        <p>{item.description}</p>
      </div>
      <p className="muted small">
        Contact details are held on file and are not shown here. They are never passed to the person
        who posted the item.
      </p>
    </CaseCard>
  );
}
