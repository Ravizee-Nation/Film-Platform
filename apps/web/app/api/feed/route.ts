import { fetchFeedPage, type FeedQuery } from '@film/contracts';
import { feedQuerySchema } from '@film/domain';
import { NextResponse, type NextRequest } from 'next/server';
import { serverApiClient } from '../../../lib/api';

// Same-origin proxy for the Home feed, so the browser never needs the API address
// and no cross-origin setup is required. Validates the query before forwarding.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const parsed = feedQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { filter, cursor, limit } = parsed.data;
  const result = await fetchFeedPage(
    serverApiClient(),
    { filter: filter as FeedQuery['filter'], cursor, limit },
    AbortSignal.timeout(5000),
  );
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
