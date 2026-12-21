import type { OpportunitySummary } from '@film/contracts';
import {
  compensationLabels,
  disciplineLabel,
  formatDeadline,
  opportunityKindLabel,
  workModeLabels,
} from '@film/domain';
import Link from 'next/link';

export const statusLabels = {
  open: 'Open',
  closing_soon: 'Closing soon',
  closed: 'Closed',
} as const;

/** "Paid · Day rate" */
export function payLine(listing: Pick<OpportunitySummary, 'compensation' | 'compensationNote'>) {
  const label = compensationLabels[listing.compensation];
  return listing.compensationNote ? `${label} · ${listing.compensationNote}` : label;
}

export function OpportunityCard({ listing, now }: { listing: OpportunitySummary; now: Date }) {
  return (
    <article className="card result-card" aria-labelledby={`o-${listing.id}`}>
      <ul className="facts" aria-label="Type and status">
        <li className="pill pill--primary">{opportunityKindLabel(listing.kind)}</li>
        {listing.status !== 'open' ? (
          <li className={`pill pill--${listing.status}`}>{statusLabels[listing.status]}</li>
        ) : null}
      </ul>
      <h2 id={`o-${listing.id}`}>
        <Link href={`/opportunities/${listing.id}`}>{listing.title}</Link>
      </h2>
      <p className="muted small">
        {listing.organization.name}
        {listing.organization.verified ? (
          <span className="verified"> ✓ Verified partner</span>
        ) : null}
      </p>
      <p>{listing.summary}</p>
      <p className="small">
        {listing.location} · {workModeLabels[listing.workMode]} · {payLine(listing)}
      </p>
      {listing.disciplines.length > 0 ? (
        <p className="muted small">For: {listing.disciplines.map(disciplineLabel).join(', ')}</p>
      ) : (
        <p className="muted small">Open to everyone</p>
      )}
      <p className="small">
        <strong>{formatDeadline(listing.deadline, now)}</strong>
      </p>
    </article>
  );
}
