'use client';

import type { StaffCase } from '@film/contracts';
import {
  staffCaseStatusLabel,
  staffCaseTone,
  staffQueues,
  waitingAgainstTarget,
  type StaffQueueKey,
} from '@film/domain';
import { CaseCard, decidedBy, type DecideAction } from './CaseCard';

/** One case in the profile-review or support queue: the facts, then a reasoned decision. */
export function StaffCaseCard({
  queue,
  item,
  now,
  targetHours,
  decide,
}: {
  queue: StaffQueueKey;
  item: StaffCase;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  const config = staffQueues[queue];
  return (
    <CaseCard
      id={item.id}
      title={item.title}
      subtitle={item.subtitle}
      waiting={waitingAgainstTarget(item.openedAt, now, targetHours)}
      decided={
        item.status === 'open'
          ? undefined
          : {
              label: decidedBy(staffCaseStatusLabel(item.status), item.decidedBy),
              tone: staffCaseTone(queue, item.status),
            }
      }
      options={config.decisions.map((decision) => ({ value: decision.key, label: decision.label }))}
      hint={config.hint}
      decide={decide}
    >
      <dl className="facts">
        {item.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      {item.sections.map((section) => (
        <div key={section.heading}>
          <h3 className="case__label">{section.heading}</h3>
          <p>{section.text}</p>
        </div>
      ))}
    </CaseCard>
  );
}
