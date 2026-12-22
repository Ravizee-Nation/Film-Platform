import type { Metadata } from 'next';
import { ListingReviewCard } from '../../components/ListingReviewCard';
import { FailureState } from '../../components/States';
import { decideListingReview } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Listing approvals' };

export default async function ListingApprovalsPage() {
  const result = await (await staffApi()).listingReviews();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Listing approvals</h1>
        </header>
        <FailureState reason={result.reason} what="listing approvals" />
      </>
    );
  }
  const { items, targetHours, demo } = result.data;
  const pending = items.filter((item) => item.status === 'pending').length;
  const now = Date.now();
  return (
    <>
      <header className="page-header">
        <h1>Listing approvals</h1>
        <p className="muted">
          {pending} waiting · target {targetHours} hours · longest-waiting first. No partner listing
          is published until the agency approves it.
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          Demonstration queue. These listings and organizations are fictional, nothing is published,
          and decisions reset when the API restarts; the audit records are real.
        </p>
      ) : null}
      {items.length === 0 ? (
        <div className="panel">
          <h2>Queue clear</h2>
          <p className="muted">No listings are waiting for approval.</p>
        </div>
      ) : (
        items.map((item) => (
          <ListingReviewCard
            key={item.id}
            item={item}
            now={now}
            targetHours={targetHours}
            decide={decideListingReview}
          />
        ))
      )}
    </>
  );
}
