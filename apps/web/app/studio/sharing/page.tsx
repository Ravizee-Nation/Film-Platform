import type { Metadata } from 'next';
import Link from 'next/link';
import { StateMessage } from '../../../components/StateViews';
import { Sharing } from '../../../components/studio/Sharing';
import { StudioShell } from '../../../components/studio/StudioShell';
import { loadSharing } from '../../../lib/sharing';

export const metadata: Metadata = { title: 'Creator Studio: Sharing' };
// Read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function Page() {
  const result = await loadSharing();
  return (
    <StudioShell
      current="sharing"
      notice={
        result.ok
          ? `Demonstration. ${result.sharing.viewer.name} and everyone named here are fictional. This is not your studio: nothing of yours has been shared with anyone.`
          : undefined
      }
    >
      {result.ok ? (
        <>
          <Sharing sharing={result.sharing} />
          <p>
            <Link href="/studio/pitch-requests">Requests to read a pitch</Link>
          </p>
        </>
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="Nothing has been shared"
          body="When you send work with an application or approve a request, it is listed here."
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load this page"
          body="Check your connection and reload the page."
          action={
            <Link className="button button--secondary" href="/studio/sharing">
              Try again
            </Link>
          }
        />
      )}
    </StudioShell>
  );
}
