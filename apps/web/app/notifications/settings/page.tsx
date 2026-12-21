import type { Metadata } from 'next';
import Link from 'next/link';
import { NotificationSettings } from '../../../components/messaging/NotificationSettings';

export const metadata: Metadata = { title: 'Notification settings' };

export default function NotificationSettingsPage() {
  return (
    <>
      <p>
        <Link href="/notifications">‹ Back to Notifications</Link>
      </p>
      <header className="page-header">
        <h1>Notification settings</h1>
        <p className="muted">Choose what you want to be told about.</p>
      </header>
      <NotificationSettings />
    </>
  );
}
