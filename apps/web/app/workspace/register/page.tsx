import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterOrganization } from '../../../components/workspace/RegisterOrganization';

export const metadata: Metadata = { title: 'Register an organization' };

export default function Page() {
  return (
    <div className="stack">
      <header className="page-header">
        <h1>Register an organization</h1>
        <p className="muted">
          For studios, production and casting companies, agencies and other industry partners.
        </p>
      </header>
      <p className="banner" role="note">
        This is a draft on this device. Nothing is sent to the agency and no organization is
        created. Registering opens with member accounts.
      </p>
      <RegisterOrganization />
      <p>
        <Link href="/workspace">Back to organization workspaces</Link>
      </p>
    </div>
  );
}
