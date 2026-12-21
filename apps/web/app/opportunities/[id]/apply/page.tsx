import { formatDate, formatDeadline } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApplicationForm } from '../../../../components/ApplicationForm';
import { StateMessage } from '../../../../components/StateViews';
import { loadOpportunity } from '../../../../lib/opportunity';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadOpportunity((await params).id);
  return { title: result.ok ? `Apply: ${result.opportunity.title}` : 'Apply' };
}

export default async function ApplyPage({ params }: Props) {
  const { id } = await params;
  const result = await loadOpportunity(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this opportunity"
        body="Check your connection and reload the page. Any draft saved in this browser is safe."
        action={
          <Link className="button button--secondary" href={`/opportunities/${id}/apply`}>
            Try again
          </Link>
        }
      />
    );
  }
  const listing = result.opportunity;
  const rsvp = listing.applyMode === 'rsvp';
  return (
    <div className="stack profile">
      <p>
        <Link href={`/opportunities/${listing.id}`}>‹ Back to the listing</Link>
      </p>
      <header className="page-header">
        <h1>{rsvp ? 'Request a place' : 'Your application'}</h1>
        <p className="muted">
          {listing.title} · {listing.organization.name}
        </p>
        <p className="small">{formatDeadline(listing.deadline, new Date())}</p>
      </header>
      {listing.status === 'closed' ? (
        <StateMessage
          title="This listing has closed"
          body={`It stopped taking ${rsvp ? 'requests' : 'applications'} on ${formatDate(listing.deadline!)}.`}
          action={
            <Link className="button button--secondary" href="/opportunities">
              Browse open opportunities
            </Link>
          }
        />
      ) : (
        <ApplicationForm opportunity={listing} />
      )}
    </div>
  );
}
