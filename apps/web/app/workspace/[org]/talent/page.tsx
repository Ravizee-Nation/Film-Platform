import { fetchDiscoverPage, type DiscoverQuery } from '@film/contracts';
import { discoverQuerySchema, seatCan } from '@film/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TalentSearch, type TalentFilters } from '../../../../components/workspace/Shortlists';
import { WorkspaceShell } from '../../../../components/workspace/WorkspaceShell';
import { serverApiClient } from '../../../../lib/api';
import { viewpoint, WorkspaceLoadError } from '../../../../lib/workspace-page';
import { loadShortlists, loadWorkspace } from '../../../../lib/workspace';

export const dynamic = 'force-dynamic';

type Search = Promise<Record<string, string | string[] | undefined>>;
type Props = { params: Promise<{ org: string }>; searchParams: Search };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const result = await loadWorkspace((await params).org, await viewpoint(searchParams));
  return {
    title: result.ok ? `${result.workspace.organization.name}: Talent search` : 'Talent search',
  };
}

/** Reads the search from the address; anything invalid falls back to "everyone". */
function searchFrom(params: Awaited<Search>): { filters: TalentFilters; cursor?: string } {
  const flat = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const parsed = discoverQuerySchema.safeParse({
    q: flat.q,
    group: flat.group || undefined,
    location: flat.location,
    available: flat.available,
    cursor: flat.cursor,
  });
  if (!parsed.success) return { filters: {} };
  const { q, group, location, available, cursor } = parsed.data;
  return {
    filters: {
      q: q || undefined,
      group,
      location: location || undefined,
      available: available === 'true' ? 'true' : undefined,
    },
    cursor,
  };
}

export default async function TalentPage({ params, searchParams }: Props) {
  const { org } = await params;
  const as = await viewpoint(searchParams);
  const workspace = await loadWorkspace(org, as);
  // One answer for an organization that does not exist and one the viewer has no seat in.
  if (!workspace.ok && workspace.reason === 'not_found') notFound();
  if (!workspace.ok) return <WorkspaceLoadError />;
  const { organization, viewingAs, seat } = workspace.workspace;
  const { filters, cursor } = searchFrom(await searchParams);
  // A seat without talent search gets no results and no shortlist names, not hidden ones.
  const allowed = seatCan(viewingAs, 'talent.search');
  const [result, shortlists] = allowed
    ? await Promise.all([
        fetchDiscoverPage(
          serverApiClient(),
          { ...filters, type: 'people', cursor, limit: 8 } as DiscoverQuery,
          AbortSignal.timeout(3000),
        ),
        loadShortlists(org, as),
      ])
    : [null, null];
  return (
    <WorkspaceShell workspace={workspace.workspace} current="talent">
      <TalentSearch
        organizationId={organization.id}
        viewingAs={viewingAs}
        seat={seat}
        filters={filters}
        result={result?.ok ? result.page : null}
        shortlists={shortlists?.ok ? shortlists.page.shortlists : []}
      />
    </WorkspaceShell>
  );
}
