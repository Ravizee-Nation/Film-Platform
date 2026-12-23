import type { AdminResult, StaffCaseList } from '@film/contracts';
import type { StaffQueueKey } from '@film/domain';
import type { DecideAction } from './CaseCard';
import { StaffCaseCard } from './StaffCaseCard';
import { FailureState } from './States';

/** A whole queue page: heading, what it is, the demonstration note, then the cases. */
export function StaffQueue({
  queue,
  title,
  intro,
  demoNote,
  result,
  decide,
}: {
  queue: StaffQueueKey;
  title: string;
  intro: string;
  demoNote: string;
  result: AdminResult<StaffCaseList>;
  decide: DecideAction;
}) {
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>{title}</h1>
        </header>
        <FailureState reason={result.reason} what={title.toLowerCase()} />
      </>
    );
  }
  const { items, targetHours, demo } = result.data;
  const open = items.filter((item) => item.status === 'open').length;
  const now = Date.now();
  return (
    <>
      <header className="page-header">
        <h1>{title}</h1>
        <p className="muted">
          {open} waiting · target {targetHours} hours · longest-waiting first. {intro}
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          {demoNote}
        </p>
      ) : null}
      {items.length === 0 ? (
        <div className="panel">
          <h2>Queue clear</h2>
          <p className="muted">Nothing is waiting.</p>
        </div>
      ) : (
        items.map((item) => (
          <StaffCaseCard
            key={item.id}
            queue={queue}
            item={item}
            now={now}
            targetHours={targetHours}
            decide={decide}
          />
        ))
      )}
    </>
  );
}
