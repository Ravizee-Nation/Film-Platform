import type { Metadata } from 'next';
import { OrganizationsTable } from '../../components/Seats';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Seats and subscriptions' };

export default async function SeatsPage() {
  const result = await (await staffApi()).partnerOrganizations();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Seats and subscriptions</h1>
        </header>
        <FailureState reason={result.reason} what="partner seats" />
      </>
    );
  }
  const { items, demo } = result.data;
  return (
    <>
      <header className="page-header">
        <h1>Seats and subscriptions</h1>
        <p className="muted">
          {items.length} partner {items.length === 1 ? 'organization' : 'organizations'}. You can
          see who holds a seat and take one away. Giving seats and choosing roles stays with each
          organization.
        </p>
      </header>
      {demo ? (
        <p className="banner" role="note">
          Demonstration organizations. These companies and people are fictional, and seat limits are
          placeholders: no plan or price has been decided.
        </p>
      ) : null}
      <OrganizationsTable items={items} />
    </>
  );
}
