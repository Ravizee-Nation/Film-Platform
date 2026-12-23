import type { Metadata } from 'next';
import Link from 'next/link';
import { SavedSearches } from '../../../components/SavedSearches';

export const metadata: Metadata = { title: 'Saved searches' };

export default function Page() {
  return (
    <>
      <header className="page-header">
        <h1>Saved searches</h1>
        <p className="muted">Searches you kept from Discover, newest first.</p>
      </header>
      <p>
        <Link href="/discover">Back to Discover</Link>
      </p>
      <SavedSearches />
    </>
  );
}
