import { fetchOpportunity } from '@film/contracts';
import { NextResponse, type NextRequest } from 'next/server';
import { serverApiClient } from '../../../../lib/api';

// Same-origin proxy for one listing, used by the saved list. Validates the id first.
export const dynamic = 'force-dynamic';

const ID = /^[a-z0-9-]{1,64}$/;

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ ok: false, reason: 'not_found' }, { status: 404 });
  const result = await fetchOpportunity(serverApiClient(), id, AbortSignal.timeout(5000));
  return NextResponse.json(result, {
    status: result.ok ? 200 : result.reason === 'not_found' ? 404 : 502,
  });
}
