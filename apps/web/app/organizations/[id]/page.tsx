import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrganizationView } from '../../../components/DirectoryPages';
import { StateMessage } from '../../../components/StateViews';
import { loadOrganization } from '../../../lib/directory';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadOrganization((await params).id);
  return { title: result.ok ? result.organization.name : 'Organization' };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const result = await loadOrganization(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this organization"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/organizations/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  return (
    <article className="stack profile" aria-labelledby="organization-name">
      <p>
        <Link href="/discover?type=organizations">‹ Back to Discover</Link>
      </p>
      {result.organization.synthetic ? (
        <p className="banner" role="note">
          Demonstration organization. This organization and its listings are fictional.
        </p>
      ) : null}
      <OrganizationView organization={result.organization} />
    </article>
  );
}
