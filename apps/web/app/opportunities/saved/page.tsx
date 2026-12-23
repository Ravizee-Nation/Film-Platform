import type { Metadata } from 'next';
import Link from 'next/link';
import { SavedListings } from '../../../components/applications/Saved';

export const metadata: Metadata = { title: 'Saved opportunities' };
export const dynamic = 'force-dynamic';

export default function SavedPage() {
  return (
    <>
      <p>
        <Link href="/opportunities">‹ Back to Opportunities</Link>
      </p>
      <header className="page-header">
        <h1>Saved opportunities</h1>
        <p className="muted">Listings you have kept to come back to.</p>
      </header>
      <p className="banner" role="note">
        Kept on this device only. Saved listings move to your account when member accounts exist.
      </p>
      <SavedListings now={new Date().toISOString()} />
    </>
  );
}
