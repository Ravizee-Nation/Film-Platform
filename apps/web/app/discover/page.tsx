import { fetchDiscoverPage, type DiscoverQuery } from '@film/contracts';
import { discoverQuerySchema } from '@film/domain';
import { sectionByKey } from '@film/ui';
import type { Metadata } from 'next';
import { Discover, type DiscoverFilters } from '../../components/Discover';
import { serverApiClient } from '../../lib/api';

export const metadata: Metadata = { title: 'Discover' };
export const dynamic = 'force-dynamic';

type Params = Record<string, string | string[] | undefined>;

/** Reads filters from the address; anything invalid falls back to the default search. */
function filtersFrom(params: Params): DiscoverFilters {
  const flat = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const parsed = discoverQuerySchema.safeParse({ ...flat, cursor: undefined, limit: undefined });
  const { type, q, group, location, available } = parsed.success
    ? parsed.data
    : discoverQuerySchema.parse({});
  return { type, q: q || undefined, group, location: location || undefined, available };
}

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { label, summary } = sectionByKey('discover');
  const filters = filtersFrom(await searchParams);
  const result = await fetchDiscoverPage(
    serverApiClient(),
    { ...filters, limit: 9 } as DiscoverQuery,
    AbortSignal.timeout(3000),
  );
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
      </header>
      <Discover initialFilters={filters} initial={result.ok ? result.page : null} />
    </>
  );
}
