import type { Metadata } from 'next';
import { InsightGroups } from '../../components/Governance';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Insights' };

export default async function Page() {
  const result = await (await staffApi()).insights();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Insights</h1>
        </header>
        <FailureState reason={result.reason} what="insights" />
      </>
    );
  }
  return (
    <>
      <header className="page-header">
        <h1>Insights</h1>
        <p className="muted">
          Totals only. A count from 1 to 4 is shown as “Fewer than 5”, so a small number cannot
          point at one person.
        </p>
      </header>
      {result.data.demo ? (
        <p className="banner" role="note">
          Demonstration figures. These numbers are invented; nothing is measured yet.
        </p>
      ) : null}
      <InsightGroups insights={result.data} />
    </>
  );
}
