import { FailureState, Message } from '../components/States';
import { OverviewTable } from '../components/OverviewTable';
import { previewEnabled, staffApi } from '../lib/api';

export default async function OverviewPage() {
  const result = await (await staffApi()).overview();
  return (
    <>
      <header className="page-header">
        <h1>Overview</h1>
        <p className="muted">Queues you can work, with the oldest item against its target.</p>
      </header>
      {result.ok ? (
        <>
          {result.data.demo ? (
            <p className="banner" role="note">
              Demonstration figures. Organizations and counts are fictional.
            </p>
          ) : null}
          <OverviewTable queues={result.data.queues} />
        </>
      ) : result.reason === 'unauthenticated' ? (
        <Message tone="restricted" title="Staff sign-in required">
          <p>
            {previewEnabled()
              ? 'Choose a role in the preview bar above to look around.'
              : 'Staff sign-in is not available in this environment yet. No admin data can be shown.'}
          </p>
        </Message>
      ) : (
        <FailureState reason={result.reason} what="the overview" />
      )}
    </>
  );
}
