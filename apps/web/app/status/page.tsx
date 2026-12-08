import type { Metadata } from 'next';
import { ApiStatusBadge } from '../../components/ApiStatusBadge';
import { fetchApiStatus } from '../../lib/api';

export const metadata: Metadata = { title: 'System status' };

// Status is read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function StatusPage() {
  const status = await fetchApiStatus();
  return (
    <>
      <header className="page-header">
        <h1>System status</h1>
        <p className="muted">Whether this web app can reach the API.</p>
      </header>
      <div className="card">
        <ApiStatusBadge status={status} />
      </div>
    </>
  );
}
