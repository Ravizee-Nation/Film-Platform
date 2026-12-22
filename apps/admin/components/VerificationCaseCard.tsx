'use client';

import type { VerificationCase } from '@film/contracts';
import { waitingAgainstTarget } from '@film/domain';
import { CaseCard, decidedBy, type DecideAction } from './CaseCard';

export type { DecideAction };

const OPTIONS = [
  { value: 'approve', label: 'Approve' },
  { value: 'deny', label: 'Deny' },
] as const;

/** One organization awaiting verification: the evidence, then a decision that requires a reason. */
export function VerificationCaseCard({
  item,
  now,
  targetHours,
  decide,
}: {
  item: VerificationCase;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  return (
    <CaseCard
      id={item.id}
      title={item.organization.name}
      subtitle={`${item.organization.kind} · ${item.organization.location}`}
      waiting={waitingAgainstTarget(item.submittedAt, now, targetHours)}
      decided={
        item.status === 'pending'
          ? undefined
          : item.status === 'approved'
            ? { label: decidedBy('Approved', item.decidedBy), tone: 'ok' }
            : { label: decidedBy('Denied', item.decidedBy), tone: 'bad' }
      }
      checks={item.checks}
      options={OPTIONS}
      hint="A denial tells the organization what to fix."
      decide={decide}
    />
  );
}
