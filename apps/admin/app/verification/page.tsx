import type { Metadata } from 'next';
import { FailureState } from '../../components/States';
import { VerificationCaseCard } from '../../components/VerificationCaseCard';
import { decideVerificationCase } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Verification' };

export default async function VerificationPage() {
  const result = await (await staffApi()).verificationCases();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Organization verification</h1>
        </header>
        <FailureState reason={result.reason} what="organization verification" />
      </>
    );
  }
  const { items, targetHours, demo } = result.data;
  const pending = items.filter((item) => item.status === 'pending').length;
  const now = Date.now();
  return (
    <>
      <header className="page-header">
        <h1>Organization verification</h1>
        <p className="muted">
          {pending} waiting · target {targetHours} hours · longest-waiting first. Only verified
          organizations can publish opportunities.
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          Demonstration queue. These organizations are fictional and decisions reset when the API
          restarts; the audit records are real.
        </p>
      ) : null}
      {items.length === 0 ? (
        <div className="panel">
          <h2>Queue clear</h2>
          <p className="muted">No organizations are waiting for verification.</p>
        </div>
      ) : (
        items.map((item) => (
          <VerificationCaseCard
            key={item.id}
            item={item}
            now={now}
            targetHours={targetHours}
            decide={decideVerificationCase}
          />
        ))
      )}
    </>
  );
}
