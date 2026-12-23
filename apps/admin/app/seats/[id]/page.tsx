import type { Metadata } from 'next';
import Link from 'next/link';
import { SeatRemovalCard } from '../../../components/SeatRemovalCard';
import { SeatsTable, VerificationPill } from '../../../components/Seats';
import { FailureState } from '../../../components/States';
import { removePartnerSeat } from '../../../lib/actions';
import { staffApi } from '../../../lib/api';

export const metadata: Metadata = { title: 'Organization seats' };

export default async function OrganizationSeatsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await (await staffApi()).partnerOrganization(id);
  const back = (
    <p>
      <Link href="/seats">All organizations</Link>
    </p>
  );
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Organization seats</h1>
        </header>
        <FailureState reason={result.reason} what="this organization" />
        {result.reason === 'not_found' ? back : null}
      </>
    );
  }
  const organization = result.data;
  return (
    <>
      {back}
      <header className="page-header">
        <h1>{organization.name}</h1>
        <p className="muted">
          {organization.kind} · <VerificationPill state={organization.verification} />
        </p>
      </header>
      {organization.synthetic ? (
        <p className="banner" role="note">
          Demonstration organization: these people are fictional, and a removal here changes no real
          access. It resets when the API restarts; the audit record is real.
        </p>
      ) : null}
      <SeatsTable organization={organization} />
      <SeatRemovalCard organization={organization} decide={removePartnerSeat} />
    </>
  );
}
