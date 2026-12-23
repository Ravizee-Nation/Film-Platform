import type { Metadata } from 'next';
import Link from 'next/link';
import { Connections } from '../../../components/Connections';
import { StateMessage } from '../../../components/StateViews';
import { loadConnections } from '../../../lib/connections';

export const metadata: Metadata = { title: 'Connections' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const result = await loadConnections();
  return (
    <>
      <header className="page-header">
        <h1>Connections</h1>
        <p className="muted">People you are connected with, and who you follow.</p>
      </header>
      <p>
        <Link href="/profile">Back to Profile</Link>
      </p>
      {result.ok ? (
        <Connections overview={result.overview} />
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="No connections yet"
          body="Connections open with member accounts. Until then you can browse people in Discover."
          action={
            <Link className="button button--secondary" href="/discover">
              Go to Discover
            </Link>
          }
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load connections"
          body="Check your connection and reload the page."
          action={
            <Link className="button button--secondary" href="/profile/connections">
              Try again
            </Link>
          }
        />
      )}
    </>
  );
}
