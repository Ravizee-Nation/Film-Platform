import type { Metadata } from 'next';
import Link from 'next/link';
import { AuditTable } from '../../components/AuditTable';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Security and audit' };

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ before?: string }>;
}) {
  const { before } = await searchParams;
  const result = await (await staffApi()).auditLog({ cursor: before, limit: 25 });
  return (
    <>
      <header className="page-header">
        <h1>Security and audit</h1>
        <p className="muted">
          Every staff decision and every refused admin request. Records cannot be edited or deleted,
          by anyone.
        </p>
      </header>
      {result.ok ? (
        <>
          <p className="muted small" role="note">
            {result.data.scope === 'all'
              ? 'You are seeing every staff member’s records.'
              : 'You are seeing your own records only. Agency owners and administrators see everyone’s.'}
          </p>
          <AuditTable items={result.data.items} />
          <p className="pager">
            {before ? <Link href="/audit">Newest</Link> : null}
            {result.data.nextCursor ? (
              <Link href={`/audit?before=${result.data.nextCursor}`}>Older records</Link>
            ) : null}
          </p>
        </>
      ) : (
        <FailureState
          reason={result.reason === 'invalid' ? 'not_found' : result.reason}
          what="the audit log"
        />
      )}
    </>
  );
}
