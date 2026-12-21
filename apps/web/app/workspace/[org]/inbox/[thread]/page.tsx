import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { inboxPath, ThreadView } from '../../../../../components/workspace/OrgInbox';
import { WorkspaceShell, workspaceHref } from '../../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../../lib/workspace-page';
import { loadOrganizationThread, loadWorkspace } from '../../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string; thread: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { org, thread } = await params;
  const result = await loadOrganizationThread(org, thread, await viewpoint(searchParams));
  return {
    title: result.ok ? `Conversation with ${result.detail.thread.person.name}` : 'Conversation',
  };
}

export default async function OrganizationThreadPage({ params, searchParams }: Props) {
  const { org, thread } = await params;
  const as = await viewpoint(searchParams);
  const [workspace, result] = await Promise.all([
    loadWorkspace(org, as),
    loadOrganizationThread(org, thread, as),
  ]);
  // One answer for no seat, a seat without the inbox, an unknown conversation and another organization's.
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
      current="inbox"
      page={{
        title: `Conversation with ${result.detail.thread.person.name}`,
        path: `${inboxPath(organization.id)}/${encodeURIComponent(result.detail.thread.id)}`,
        back: {
          label: `${organization.name}: Inbox`,
          href: workspaceHref(organization.id, 'inbox', viewingAs, seat),
        },
      }}
    >
      <ThreadView detail={result.detail} now={new Date()} />
    </WorkspaceShell>
  );
}
