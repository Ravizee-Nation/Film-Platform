import { INVESTOR_NOTICE } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PitchRequestsView } from '../../../components/investor/Investor';
import { StateMessage } from '../../../components/StateViews';
import { StudioShell } from '../../../components/studio/StudioShell';
import { loadPitchRequests } from '../../../lib/investor';

export const metadata: Metadata = { title: 'Creator Studio: Pitch requests' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const result = await loadPitchRequests();
  return (
    <StudioShell current="sharing" notice={`${INVESTOR_NOTICE} This is not your studio.`}>
      <h2>Pitch requests</h2>
      {result.ok ? (
        <PitchRequestsView page={result.page} />
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="Nobody has asked to read a pitch"
          body="When an approved partner asks to read one of your pitches, the request appears here."
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load this page"
          body="Check your connection and reload the page."
          action={
            <Link className="button button--secondary" href="/studio/pitch-requests">
              Try again
            </Link>
          }
        />
      )}
    </StudioShell>
  );
}
