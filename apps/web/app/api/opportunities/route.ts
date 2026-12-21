import { fetchOpportunities, type OpportunityQuery } from '@film/contracts';
import { opportunityQuerySchema } from '@film/domain';
import { NextResponse, type NextRequest } from 'next/server';
import { serverApiClient } from '../../../lib/api';

// Same-origin proxy for browsing opportunities. Validates the query before forwarding.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const parsed = opportunityQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const result = await fetchOpportunities(
    serverApiClient(),
    parsed.data as OpportunityQuery,
    AbortSignal.timeout(5000),
  );
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
