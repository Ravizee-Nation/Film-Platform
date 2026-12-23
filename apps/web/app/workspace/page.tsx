import type { Metadata } from 'next';
import Link from 'next/link';
import { StateMessage } from '../../components/StateViews';
import { Memberships } from '../../components/workspace/Memberships';
import { loadMemberships } from '../../lib/workspace';

export const metadata: Metadata = { title: 'Organization workspaces' };
// Read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function WorkspacesPage() {
  const result = await loadMemberships();
  return (
    <>
      <header className="page-header">
        <h1>Organization workspaces</h1>
        <p className="muted">
          Where studios, casting teams and other industry partners manage listings, applicants and
          their team.
        </p>
      </header>
      <p>
        <Link href="/workspace/register">Register an organization</Link>
      </p>
      {result.ok ? (
        <Memberships page={result.page} />
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="Organization workspaces are not open yet"
          body="Verified industry partners will manage their listings and team here."
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load your organizations"
          body="Check your connection and try again."
          action={
            <Link className="button button--secondary" href="/workspace">
              Try again
            </Link>
          }
        />
      )}
    </>
  );
}
