import { passwordAccepted, PREVIEW_REALM, previewGate } from '@film/domain';
import { NextResponse, type NextRequest } from 'next/server';

const NO_INDEX = 'noindex, nofollow, noarchive';

/**
 * Private preview gate. With PREVIEW_PASSWORD set, every request (pages, API routes and
 * static files) needs the shared password, and nothing may be indexed. With nothing
 * set, as in local development and tests, it does nothing. Half-configured, it
 * refuses everything.
 *
 * This is a gate on a demonstration, not member sign-in.
 */
export function proxy(request: NextRequest) {
  const gate = previewGate({
    password: process.env.PREVIEW_PASSWORD,
    token: process.env.PREVIEW_ACCESS_TOKEN,
  });
  if (gate.state === 'open') return NextResponse.next();
  if (gate.state === 'misconfigured') {
    // The reason goes to the server log only.
    console.error(`Private preview is misconfigured: ${gate.problem}`);
    return new NextResponse('This preview is not available.', {
      status: 503,
      headers: { 'X-Robots-Tag': NO_INDEX, 'Cache-Control': 'no-store' },
    });
  }
  if (!passwordAccepted(gate, request.headers.get('authorization'))) {
    return new NextResponse('This preview is private.', {
      status: 401,
      headers: {
        'WWW-Authenticate': `Basic realm="${PREVIEW_REALM}", charset="UTF-8"`,
        'X-Robots-Tag': NO_INDEX,
        'Cache-Control': 'no-store',
      },
    });
  }
  const response = NextResponse.next();
  response.headers.set('X-Robots-Tag', NO_INDEX);
  return response;
}
