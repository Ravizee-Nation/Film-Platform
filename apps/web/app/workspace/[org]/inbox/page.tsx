import { isThreadFilter, seatCan } from '@film/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InboxRestricted, ThreadList } from '../../../../components/workspace/OrgInbox';
import { WorkspaceShell } from '../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../lib/workspace-page';
import { loadOrganizationInbox, loadWorkspace } from '../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const result = await loadWorkspace((await params).org, await viewpoint(searchParams));
  return { title: result.ok ? `${result.workspace.organization.name}: Inbox` : 'Inbox' };
}

export default async function OrganizationInboxPage({ params, searchParams }: Props) {
  const { org } = await params;
  const as = await viewpoint(searchParams);
  const requested = (await searchParams).filter;
  const filter = typeof requested === 'string' && isThreadFilter(requested) ? requested : 'all';
  const workspace = await loadWorkspace(org, as);
  // One answer for an organization that does not exist and one the viewer has no seat in.
  if (!workspace.ok && workspace.reason === 'not_found') notFound();
  if (!workspace.ok) return <WorkspaceLoadError />;
  const { viewingAs } = workspace.workspace;
  // A seat that may not contact people is told so; the server sends it no conversations.
  if (!seatCan(viewingAs, 'candidates.message')) {
    return (
      <WorkspaceShell workspace={workspace.workspace} current="inbox">
        <InboxRestricted viewingAs={viewingAs} />
      </WorkspaceShell>
    );
  }
  const result = await loadOrganizationInbox(org, as);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) return <WorkspaceLoadError />;
  return (
    <WorkspaceShell workspace={workspace.workspace} current="inbox">
      <ThreadList inbox={result.inbox} filter={filter} now={new Date()} />
    </WorkspaceShell>
  );
}
