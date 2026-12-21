import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  ApplicantView,
  applicantsPath,
} from '../../../../../../../components/workspace/Applicants';
import {
  WorkspaceShell,
  withViewpoint,
} from '../../../../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../../../../lib/workspace-page';
import { loadApplicant, loadWorkspace } from '../../../../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ org: string; listing: string; applicant: string }>;
  searchParams: WorkspaceSearch;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { org, listing, applicant } = await params;
  const result = await loadApplicant(org, listing, applicant, await viewpoint(searchParams));
  return { title: result.ok ? `Application: ${result.detail.applicant.name}` : 'Application' };
}

export default async function ApplicantPage({ params, searchParams }: Props) {
  const { org, listing, applicant } = await params;
  const as = await viewpoint(searchParams);
  const [workspace, result] = await Promise.all([
    loadWorkspace(org, as),
    loadApplicant(org, listing, applicant, as),
  ]);
  if (
    (!workspace.ok && workspace.reason === 'not_found') ||
    (!result.ok && result.reason === 'not_found')
  ) {
    notFound();
  }
  if (!workspace.ok || !result.ok) return <WorkspaceLoadError />;
  const { organization, viewingAs, seat } = workspace.workspace;
  const { detail } = result;
  const board = applicantsPath(organization.id, detail.listing.id);
  return (
    <WorkspaceShell
      workspace={workspace.workspace}
      current="listings"
      page={{
        title: `Application: ${detail.applicant.name}`,
        path: `${board}/${detail.applicant.id}`,
        back: {
          label: `Applicants: ${detail.listing.title}`,
          href: withViewpoint(board, viewingAs, seat),
        },
      }}
    >
      <ApplicantView detail={detail} now={new Date()} />
    </WorkspaceShell>
  );
}
