'use client';

import type { MemberAccountDetail } from '@film/contracts';
import { accountActionsFor, accountStatusLabel } from '@film/domain';
import { CaseCard, type DecideAction } from './CaseCard';

/** Restrict, suspend or reinstate: only the actions that apply to the current standing. */
export function PersonActionCard({
  person,
  decide,
}: {
  person: Pick<MemberAccountDetail, 'id' | 'name' | 'status'>;
  decide: DecideAction;
}) {
  return (
    <CaseCard
      id={person.id}
      title="Change this account's standing"
      subtitle={`${person.name} is ${accountStatusLabel(person.status).toLowerCase()}.`}
      legend="Action"
      submitLabel="Record action"
      options={accountActionsFor(person.status).map((action) => ({
        value: action.key,
        label: action.label,
      }))}
      hint="The member is told this reason."
      decide={decide}
    />
  );
}
