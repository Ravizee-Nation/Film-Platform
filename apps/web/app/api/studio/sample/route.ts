import { fetchSampleStudio } from '@film/contracts';
import { NextResponse } from 'next/server';
import { serverApiClient } from '../../../../lib/api';

// Same-origin proxy for the fictional sample studio.
export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await fetchSampleStudio(serverApiClient(), AbortSignal.timeout(5000));
  const status = result.ok ? 200 : result.reason === 'not_found' ? 404 : 502;
  return NextResponse.json(result, { status });
}
