import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShortlistList } from '../../../../components/workspace/Shortlists';
import { WorkspaceShell } from '../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../lib/workspace-page';
import { loadShortlists, loadWorkspace } from '../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const result = await loadWorkspace((await params).org, await viewpoint(searchParams));
  return { title: result.ok ? `${result.workspace.organization.name}: Shortlists` : 'Shortlists' };
}

export default async function ShortlistsPage({ params, searchParams }: Props) {
  const { org } = await params;
  const as = await viewpoint(searchParams);
  const [workspace, result] = await Promise.all([loadWorkspace(org, as), loadShortlists(org, as)]);
  // One answer for an organization that does not exist and one the viewer has no seat in.
  if (
    (!workspace.ok && workspace.reason === 'not_found') ||
    (!result.ok && result.reason === 'not_found')
  ) {
    notFound();
  }
  if (!workspace.ok || !result.ok) return <WorkspaceLoadError />;
  return (
    <WorkspaceShell workspace={workspace.workspace} current="shortlists">
      <ShortlistList page={result.page} now={new Date()} />
    </WorkspaceShell>
  );
}
