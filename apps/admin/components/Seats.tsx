import type { PartnerOrganization, PartnerOrganizationDetail } from '@film/contracts';
import { partnerSeatStatusLabels, seatRoleLabel, verificationStateLabels } from '@film/domain';
import Link from 'next/link';

const seatTone = { active: 'ok', invited: 'warn', removed: 'bad' } as const;
const verificationTone = {
  verified: 'ok',
  pending: 'warn',
  changes_requested: 'warn',
  not_submitted: 'warn',
  denied: 'bad',
} as const;

export function VerificationPill({ state }: { state: PartnerOrganization['verification'] }) {
  return (
    <span className={`pill pill--${verificationTone[state]}`}>
      {verificationStateLabels[state]}
    </span>
  );
}

export function OrganizationsTable({ items }: { items: readonly PartnerOrganization[] }) {
  if (items.length === 0) {
    return (
      <div className="panel">
        <h2>No partner organizations yet</h2>
        <p className="muted">Organizations appear here once they register.</p>
      </div>
    );
  }
  return (
    <div className="panel table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Organization</th>
            <th scope="col">Verification</th>
            <th scope="col" className="num">
              Seats in use
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <th scope="row">
                <Link href={`/seats/${item.id}`}>{item.name}</Link>
                <div className="muted small">{item.kind}</div>
              </th>
              <td>
                <VerificationPill state={item.verification} />
              </td>
              <td className="num">
                {item.seatsUsed} of {item.seatLimit}
                {item.seatsUsed >= item.seatLimit ? (
                  <div className="muted small">All seats taken</div>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SeatsTable({ organization }: { organization: PartnerOrganizationDetail }) {
  return (
    <div className="panel table-scroll">
      <table>
        <caption>
          Seats: {organization.seatsUsed} of {organization.seatLimit} in use
        </caption>
        <thead>
          <tr>
            <th scope="col">Person</th>
            <th scope="col">Seat</th>
            <th scope="col">Status</th>
            <th scope="col">Since</th>
          </tr>
        </thead>
        <tbody>
          {organization.seats.map((seat) => (
            <tr key={seat.id}>
              <th scope="row">{seat.name}</th>
              <td>{seatRoleLabel(seat.role)}</td>
              <td>
                <span className={`pill pill--${seatTone[seat.status]}`}>
                  {partnerSeatStatusLabels[seat.status]}
                </span>
                {seat.removedBy ? <div className="muted small">by {seat.removedBy}</div> : null}
              </td>
              <td>{seat.since.slice(0, 10)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
