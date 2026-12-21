import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShortlistView, shortlistsPath } from '../../../../../components/workspace/Shortlists';
import { WorkspaceShell, workspaceHref } from '../../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../../lib/workspace-page';
import { loadShortlist, loadWorkspace } from '../../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string; shortlist: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { org, shortlist } = await params;
  const result = await loadShortlist(org, shortlist, await viewpoint(searchParams));
  return { title: result.ok ? `Shortlist: ${result.detail.shortlist.name}` : 'Shortlist' };
}

export default async function ShortlistPage({ params, searchParams }: Props) {
  const { org, shortlist } = await params;
  const as = await viewpoint(searchParams);
  const [workspace, result] = await Promise.all([
    loadWorkspace(org, as),
    loadShortlist(org, shortlist, as),
  ]);
  // One answer for no seat, an unknown shortlist and another organization's shortlist.
  if (
    (!workspace.ok && workspace.reason === 'not_found') ||
    (!result.ok && result.reason === 'not_found')
  ) {
    notFound();
  }
  if (!workspace.ok || !result.ok) return <WorkspaceLoadError />;
  const { organization, viewingAs, seat } = workspace.workspace;
  return (
    <WorkspaceShell
      workspace={workspace.workspace}
      current="shortlists"
      page={{
        title: `Shortlist: ${result.detail.shortlist.name}`,
        path: `${shortlistsPath(organization.id)}/${encodeURIComponent(result.detail.shortlist.id)}`,
        back: {
          label: `${organization.name}: Shortlists`,
          href: workspaceHref(organization.id, 'shortlists', viewingAs, seat),
        },
      }}
    >
      <ShortlistView detail={result.detail} now={new Date()} />
    </WorkspaceShell>
  );
}
