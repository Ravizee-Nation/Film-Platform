import type { Metadata } from 'next';
import { AnnouncementCard, AnnouncementComposer } from '../../components/Announcements';
import { FailureState } from '../../components/States';
import { draftAnnouncement, publishAnnouncement, withdrawAnnouncement } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Announcements' };

export default async function AnnouncementsPage() {
  const result = await (await staffApi()).announcements();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Announcements</h1>
        </header>
        <FailureState reason={result.reason} what="announcements" />
      </>
    );
  }
  const { items, demo } = result.data;
  return (
    <>
      <header className="page-header">
        <h1>Announcements</h1>
        <p className="muted">
          Write a draft, publish it, and withdraw it if it is wrong. Every step is in the audit log.
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          Demonstration only. Publishing here does not reach the Home feed yet, and announcements
          reset when the API restarts; the audit records are real.
        </p>
      ) : null}
      <AnnouncementComposer save={draftAnnouncement} />
      {items.length === 0 ? (
        <div className="panel">
          <h2>No announcements yet</h2>
          <p className="muted">Drafts and published announcements appear here.</p>
        </div>
      ) : (
        items.map((item) => (
          <AnnouncementCard
            key={`${item.id}-${item.status}`}
            item={item}
            publish={publishAnnouncement}
            withdraw={withdrawAnnouncement}
          />
        ))
      )}
    </>
  );
}
