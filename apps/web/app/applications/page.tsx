import { isMyApplicationFilter } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Tracker } from '../../components/applications/Tracker';
import { StateMessage } from '../../components/StateViews';
import { loadApplications } from '../../lib/applications';

export const metadata: Metadata = { title: 'My applications' };
// Read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string | string[] }>;
}) {
  const requested = (await searchParams).filter;
  const filter =
    typeof requested === 'string' && isMyApplicationFilter(requested) ? requested : 'all';
  const result = await loadApplications();
  return (
    <>
      <p>
        <Link href="/opportunities">‹ Back to Opportunities</Link>
      </p>
      <header className="page-header">
        <h1>My applications</h1>
        <p className="muted">Everything you have applied to, and where each one stands.</p>
      </header>
      {result.ok ? (
        <Tracker applications={result.applications} filter={filter} />
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="No applications yet"
          body="When you apply to an opportunity, it appears here with its status."
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load your applications"
          body="Check your connection and try again."
          action={
            <Link className="button button--secondary" href="/applications">
              Try again
            </Link>
          }
        />
      )}
    </>
  );
}
