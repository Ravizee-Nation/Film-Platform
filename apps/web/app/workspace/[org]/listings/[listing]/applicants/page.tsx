import { isApplicantFilter } from '@film/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApplicantList, applicantsPath } from '../../../../../../components/workspace/Applicants';
import {
  WorkspaceShell,
  workspaceHref,
} from '../../../../../../components/workspace/WorkspaceShell';
import {
  viewpoint,
  WorkspaceLoadError,
  type WorkspaceSearch,
} from '../../../../../../lib/workspace-page';
import { loadApplicants, loadWorkspace } from '../../../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string; listing: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { org, listing } = await params;
  const result = await loadApplicants(org, listing, await viewpoint(searchParams));
  return { title: result.ok ? `Applicants: ${result.board.listing.title}` : 'Applicants' };
}

export default async function ApplicantsPage({ params, searchParams }: Props) {
  const { org, listing } = await params;
  const as = await viewpoint(searchParams);
  const requested = (await searchParams).filter;
  const filter = typeof requested === 'string' && isApplicantFilter(requested) ? requested : 'all';
  const [workspace, result] = await Promise.all([
    loadWorkspace(org, as),
    loadApplicants(org, listing, as),
  ]);
  // One answer for no seat, an unknown listing and another organization's listing.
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
      current="listings"
      page={{
        title: `Applicants: ${result.board.listing.title}`,
        path: applicantsPath(organization.id, result.board.listing.id),
        back: {
          label: `${organization.name}: Listings`,
          href: workspaceHref(organization.id, 'listings', viewingAs, seat),
        },
      }}
    >
      <ApplicantList board={result.board} filter={filter} now={new Date()} />
    </WorkspaceShell>
  );
}
