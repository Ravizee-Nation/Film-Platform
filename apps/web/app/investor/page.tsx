import type { Metadata } from 'next';
import Link from 'next/link';
import { InvestorHome, InvestorShell } from '../../components/investor/Investor';
import { StateMessage } from '../../components/StateViews';
import { loadInvestorOverview } from '../../lib/investor';

export const metadata: Metadata = { title: 'Project partnerships' };
// Read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function Page() {
  const result = await loadInvestorOverview();
  return (
    <InvestorShell
      title="Project partnerships"
      lead="For investors, sponsors and strategic partners approved by the agency."
    >
      {result.ok ? (
        <InvestorHome overview={result.overview} />
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="This area is not open"
          body="Project partnerships open only after legal review, and only to partners the agency has approved."
          action={
            <Link className="button button--secondary" href="/investor/apply">
              How partner status will be requested
            </Link>
          }
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load this page"
          body="Check your connection and reload the page."
          action={
            <Link className="button button--secondary" href="/investor">
              Try again
            </Link>
          }
        />
      )}
    </InvestorShell>
  );
}
