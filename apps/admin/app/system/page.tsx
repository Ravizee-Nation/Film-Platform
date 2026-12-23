import type { Metadata } from 'next';
import { SystemChecks } from '../../components/Governance';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'System health' };

export default async function Page() {
  const result = await (await staffApi()).systemStatus();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>System health</h1>
        </header>
        <FailureState reason={result.reason} what="system health" />
      </>
    );
  }
  return (
    <>
      <header className="page-header">
        <h1>System health</h1>
        <p className="muted">
          Live checks, made when this page loaded. Error rates and background jobs are not built.
        </p>
      </header>

      <SystemChecks status={result.data} />
    </>
  );
}
