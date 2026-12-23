import type { Metadata } from 'next';
import { StaffTable, RoleTable } from '../../components/Governance';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Roles and access' };

export default async function Page() {
  const result = await (await staffApi()).staffDirectory();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Roles and access</h1>
        </header>
        <FailureState reason={result.reason} what="roles and access" />
      </>
    );
  }
  return (
    <>
      <header className="page-header">
        <h1>Roles and access</h1>
        <p className="muted">
          Who is on the agency staff and what each role can open. Read-only: roles cannot be changed
          here until staff sign-in exists.
        </p>
      </header>
      {result.data.demo ? (
        <p className="banner" role="note">
          Demonstration staff. These people are fictional. The roles and what they can open are the
          real rules the API enforces.
        </p>
      ) : null}
      <StaffTable directory={result.data} />
      <RoleTable />
    </>
  );
}
