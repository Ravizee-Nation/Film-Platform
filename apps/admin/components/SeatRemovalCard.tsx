'use client';

import type { PartnerOrganizationDetail } from '@film/contracts';
import { removableSeats, seatRoleLabel } from '@film/domain';
import { CaseCard, type DecideAction } from './CaseCard';
import { Message } from './States';

/** Take one seat away. The only owner seat is never offered, and the API refuses it too. */
export function SeatRemovalCard({
  organization,
  decide,
}: {
  organization: Pick<PartnerOrganizationDetail, 'id' | 'name' | 'seats'>;
  decide: DecideAction;
}) {
  const removable = removableSeats(organization.seats);
  if (removable.length === 0) {
    return (
      <Message tone="neutral" title="No seat can be removed">
        <p>The only seat left is the owner’s, and an organization must keep one owner.</p>
      </Message>
    );
  }
  const protectedOwner = organization.seats.some(
    (seat) => seat.status === 'active' && seat.role === 'owner' && !removable.includes(seat),
  );
  return (
    <CaseCard
      id={organization.id}
      title="Remove a seat"
      subtitle={`The person loses access to ${organization.name}’s workspace. Their own member account is not changed.`}
      legend="Seat to remove"
      submitLabel="Remove seat"
      options={removable.map((seat) => ({
        value: seat.id,
        label: `${seat.name} (${seatRoleLabel(seat.role)}${seat.status === 'invited' ? ', invited' : ''})`,
      }))}
      hint="The organization’s owners are told this reason."
      blocked={
        protectedOwner
          ? 'The only owner seat is not offered: an organization must keep one owner.'
          : undefined
      }
      decide={decide}
    />
  );
}
