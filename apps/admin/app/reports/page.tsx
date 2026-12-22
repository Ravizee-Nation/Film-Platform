import type { Metadata } from 'next';
import { ReportCard } from '../../components/ReportCard';
import { FailureState } from '../../components/States';
import { decideContentReport } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Reports and moderation' };

export default async function ReportsPage() {
  const result = await (await staffApi()).contentReports();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Reports and moderation</h1>
        </header>
        <FailureState reason={result.reason} what="reports and moderation" />
      </>
    );
  }
  const { items, targetHours, demo } = result.data;
  const open = items.filter((item) => item.status === 'open').length;
  const now = Date.now();
  return (
    <>
      <header className="page-header">
        <h1>Reports and moderation</h1>
        <p className="muted">
          {open} waiting · target {targetHours} hours · longest-waiting first. You see the reported
          item and how many people reported it, never who.
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          Demonstration queue. These people and reports are fictional, nothing is really removed,
          and decisions reset when the API restarts; the audit records are real.
        </p>
      ) : null}
      {items.length === 0 ? (
        <div className="panel">
          <h2>Queue clear</h2>
          <p className="muted">No reports are waiting for review.</p>
        </div>
      ) : (
        items.map((item) => (
          <ReportCard
            key={item.id}
            item={item}
            now={now}
            targetHours={targetHours}
            decide={decideContentReport}
          />
        ))
      )}
    </>
  );
}
