import type { Metadata } from 'next';
import { RightsComplaintCard } from '../../components/RightsComplaintCard';
import { FailureState } from '../../components/States';
import { decideRightsComplaint } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Rights complaints' };

export default async function RightsComplaintsPage() {
  const result = await (await staffApi()).rightsComplaints();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Rights complaints</h1>
        </header>
        <FailureState reason={result.reason} what="rights complaints" />
      </>
    );
  }
  const { items, targetHours, demo } = result.data;
  const open = items.filter((item) => item.status === 'open').length;
  const now = Date.now();
  return (
    <>
      <header className="page-header">
        <h1>Rights complaints</h1>
        <p className="muted">
          {open} waiting · target {targetHours} hours · longest-waiting first. An item is only taken
          down on a complaint whose maker has confirmed it.
        </p>
      </header>
      <p className="banner" role="note">
        {demo
          ? 'Demonstration queue. These people and complaints are fictional, nothing is really taken down, and decisions reset when the API restarts; the audit records are real. '
          : ''}
        This is the agency’s own review, not a legal notice procedure. The process and its wording
        need legal advice before any real complaint is handled, and replies from the person who
        posted the item are not built yet.
      </p>
      {items.length === 0 ? (
        <div className="panel">
          <h2>Queue clear</h2>
          <p className="muted">No rights complaints are waiting.</p>
        </div>
      ) : (
        items.map((item) => (
          <RightsComplaintCard
            key={item.id}
            item={item}
            now={now}
            targetHours={targetHours}
            decide={decideRightsComplaint}
          />
        ))
      )}
    </>
  );
}
