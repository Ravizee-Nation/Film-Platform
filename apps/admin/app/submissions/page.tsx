import type { Metadata } from 'next';
import { FailureState } from '../../components/States';
import { SubmissionFlagCard } from '../../components/SubmissionFlagCard';
import { decideSubmissionFlag } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Submission oversight' };

export default async function SubmissionsPage() {
  const result = await (await staffApi()).submissionFlags();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Submission oversight</h1>
        </header>
        <FailureState reason={result.reason} what="submission oversight" />
      </>
    );
  }
  const { items, targetHours, demo } = result.data;
  const open = items.filter((item) => item.status === 'open').length;
  const now = Date.now();
  return (
    <>
      <header className="page-header">
        <h1>Submission oversight</h1>
        <p className="muted">
          {open} waiting · target {targetHours} hours · longest-waiting first. You see who sent what
          to whom and who can open it, never the work itself.
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          Demonstration queue. These works, creators and organizations are fictional, no access is
          really changed, and decisions reset when the API restarts; the audit records are real.
        </p>
      ) : null}
      {items.length === 0 ? (
        <div className="panel">
          <h2>Queue clear</h2>
          <p className="muted">No submissions are flagged.</p>
        </div>
      ) : (
        items.map((item) => (
          <SubmissionFlagCard
            key={item.id}
            item={item}
            now={now}
            targetHours={targetHours}
            decide={decideSubmissionFlag}
          />
        ))
      )}
    </>
  );
}
