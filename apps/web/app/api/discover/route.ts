import { fetchDiscoverPage, type DiscoverQuery } from '@film/contracts';
import { discoverQuerySchema } from '@film/domain';
import { NextResponse, type NextRequest } from 'next/server';
import { serverApiClient } from '../../../lib/api';

// Same-origin proxy for Discover search. Validates the query before forwarding.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const parsed = discoverQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const result = await fetchDiscoverPage(
    serverApiClient(),
    parsed.data as DiscoverQuery,
    AbortSignal.timeout(5000),
  );
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
