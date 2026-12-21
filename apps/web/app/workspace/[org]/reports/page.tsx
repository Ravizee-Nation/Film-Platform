import { seatCan } from '@film/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReportsRestricted, ReportView } from '../../../../components/workspace/Reports';
import { WorkspaceShell } from '../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../lib/workspace-page';
import { loadWorkspace, loadWorkspaceReport } from '../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const result = await loadWorkspace((await params).org, await viewpoint(searchParams));
  return { title: result.ok ? `${result.workspace.organization.name}: Reports` : 'Reports' };
}

export default async function ReportsPage({ params, searchParams }: Props) {
  const { org } = await params;
  const as = await viewpoint(searchParams);
  const workspace = await loadWorkspace(org, as);
  // One answer for an organization that does not exist and one the viewer has no seat in.
  if (!workspace.ok && workspace.reason === 'not_found') notFound();
  if (!workspace.ok) return <WorkspaceLoadError />;
  const { viewingAs } = workspace.workspace;
  // A seat without reports is told so; the server sends it no numbers.
  if (!seatCan(viewingAs, 'reports.read')) {
    return (
      <WorkspaceShell workspace={workspace.workspace} current="reports">
        <ReportsRestricted viewingAs={viewingAs} />
      </WorkspaceShell>
    );
  }
  const result = await loadWorkspaceReport(org, as);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) return <WorkspaceLoadError />;
  return (
    <WorkspaceShell workspace={workspace.workspace} current="reports">
      <ReportView report={result.report} now={new Date()} />
    </WorkspaceShell>
  );
}
