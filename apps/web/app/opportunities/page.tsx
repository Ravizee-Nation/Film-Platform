import { fetchOpportunities, type OpportunityQuery } from '@film/contracts';
import { opportunityQuerySchema } from '@film/domain';
import { sectionByKey } from '@film/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Opportunities, type OpportunityFilters } from '../../components/Opportunities';
import { serverApiClient } from '../../lib/api';
import { OPPORTUNITY_PAGE_SIZE } from '../../lib/opportunity-filters';

export const metadata: Metadata = { title: 'Opportunities' };
export const dynamic = 'force-dynamic';

type Params = Record<string, string | string[] | undefined>;

/** Reads filters from the address; anything invalid falls back to showing everything. */
function filtersFrom(params: Params): OpportunityFilters {
  const flat = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const parsed = opportunityQuerySchema.safeParse({ ...flat, cursor: undefined, limit: undefined });
  const { category, q, group, location, paid } = parsed.success
    ? parsed.data
    : opportunityQuerySchema.parse({});
  return { category, q: q || undefined, group, location: location || undefined, paid };
}

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { label, summary } = sectionByKey('opportunities');
  const filters = filtersFrom(await searchParams);
  const result = await fetchOpportunities(
    serverApiClient(),
    { ...filters, limit: OPPORTUNITY_PAGE_SIZE } as OpportunityQuery,
    AbortSignal.timeout(3000),
  );
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
        <nav aria-label="Your opportunities">
          <ul className="chips chips--links">
            <li>
              <Link className="chip" href="/applications">
                My applications
              </Link>
            </li>
            <li>
              <Link className="chip" href="/opportunities/saved">
                Saved
              </Link>
            </li>
          </ul>
        </nav>
      </header>
      <Opportunities
        initialFilters={filters}
        initial={result.ok ? result.page : null}
        now={new Date().toISOString()}
      />
    </>
  );
}
