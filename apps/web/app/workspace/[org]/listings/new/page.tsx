import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingEditor } from '../../../../../components/workspace/ListingEditor';
import { Restricted } from '../../../../../components/workspace/Sections';
import { WorkspaceShell, workspaceHref } from '../../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../../lib/workspace-page';
import { loadWorkspace } from '../../../../../lib/workspace';

export const metadata: Metadata = { title: 'New listing' };
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string }>; searchParams: WorkspaceSearch };

export default async function NewListingPage({ params, searchParams }: Props) {
  const { org } = await params;
  const result = await loadWorkspace(org, await viewpoint(searchParams));
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) return <WorkspaceLoadError />;
  const { workspace } = result;
  const { organization, viewingAs, seat, permissions } = workspace;
  return (
    <WorkspaceShell
      workspace={workspace}
      current="listings"
      page={{
        title: 'New listing',
        path: `/workspace/${encodeURIComponent(organization.id)}/listings/new`,
        back: {
          label: `${organization.name}: Listings`,
          href: workspaceHref(organization.id, 'listings', viewingAs, seat),
        },
      }}
    >
      {permissions.includes('listings.edit') ? (
        <ListingEditor
          organization={{
            id: organization.id,
            name: organization.name,
            verified: organization.verified,
          }}
          canSend={permissions.includes('listings.publish')}
        />
      ) : (
        <Restricted workspace={workspace} what="the listing editor" />
      )}
    </WorkspaceShell>
  );
}
