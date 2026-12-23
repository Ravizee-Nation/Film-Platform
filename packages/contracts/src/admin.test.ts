import { describe, expect, it } from 'vitest';
import { adminApi, createApiClient } from './index';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const error = (code: string, status: number) =>
  json({ error: { code, message: 'x', requestId: 'r' } }, status);

describe('adminApi', () => {
  it('sends the configured headers and returns data', async () => {
    const client = createApiClient('http://api.test', {
      headers: { 'x-admin-preview-role': 'owner' },
      fetch: async (request: Request) => {
        expect(new URL(request.url).pathname).toBe('/admin/v1/me');
        expect(request.headers.get('x-admin-preview-role')).toBe('owner');
        return json({ id: 's', name: 'S', role: 'owner', permissions: [], preview: true });
      },
    });
    expect(await adminApi(client).me()).toMatchObject({ ok: true, data: { role: 'owner' } });
  });

  it.each([
    [400, 'invalid'],
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [409, 'conflict'],
    [503, 'unavailable'],
    [500, 'unavailable'],
  ] as const)('maps HTTP %i to "%s"', async (status, reason) => {
    const client = createApiClient('http://api.test', { fetch: async () => error('X', status) });
    expect(await adminApi(client).overview()).toEqual({ ok: false, reason });
  });

  it('a network failure is "unavailable", never a throw', async () => {
    const client = createApiClient('http://api.test', {
      fetch: async () => {
        throw new TypeError('offline');
      },
    });
    expect(await adminApi(client).auditLog()).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('posts a decision with its reason to the case', async () => {
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        expect(request.method).toBe('POST');
        expect(new URL(request.url).pathname).toBe('/admin/v1/verification-cases/vc-1/decision');
        expect(await request.json()).toEqual({
          decision: 'deny',
          reason: 'Domain does not match.',
        });
        return json({ id: 'vc-1', status: 'denied' });
      },
    });
    expect(
      await adminApi(client).decideVerification('vc-1', {
        decision: 'deny',
        reason: 'Domain does not match.',
      }),
    ).toMatchObject({
      ok: true,
    });
  });

  it('reads both queues and posts listing and report decisions to the right case', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const path = new URL(request.url).pathname;
        seen.push(`${request.method} ${path}`);
        if (request.method === 'POST') {
          const body = (await request.json()) as { decision: string };
          return json({ id: path.split('/')[4], status: body.decision });
        }
        return json({ items: [], targetHours: 24, demo: true });
      },
    });
    const api = adminApi(client);
    expect(await api.listingReviews()).toMatchObject({ ok: true, data: { items: [] } });
    expect(await api.contentReports()).toMatchObject({ ok: true });
    expect(
      await api.decideListingReview('lr-1', {
        decision: 'request_changes',
        reason: 'State the day rate.',
      }),
    ).toMatchObject({ ok: true, data: { id: 'lr-1', status: 'request_changes' } });
    expect(
      await api.decideContentReport('rp-1', { decision: 'remove', reason: 'Asks for a fee.' }),
    ).toMatchObject({ ok: true, data: { id: 'rp-1' } });
    expect(seen).toEqual([
      'GET /admin/v1/listing-reviews',
      'GET /admin/v1/content-reports',
      'POST /admin/v1/listing-reviews/lr-1/decision',
      'POST /admin/v1/content-reports/rp-1/decision',
    ]);
  });

  it('passes on why the API refused, when it says', async () => {
    const refusal = (details?: object) =>
      createApiClient('http://api.test', {
        fetch: async () =>
          json({ error: { code: 'CONFLICT', message: 'x', requestId: 'r', details } }, 409),
      });
    const body = { decision: 'approve', reason: 'Pay and dates are clear.' } as const;
    expect(
      await adminApi(refusal({ status: 'organization_unverified' })).decideListingReview(
        'lr-1',
        body,
      ),
    ).toEqual({ ok: false, reason: 'conflict', detail: 'organization_unverified' });
    expect(await adminApi(refusal()).decideListingReview('lr-1', body)).toEqual({
      ok: false,
      reason: 'conflict',
    });
  });

  it('looks up people, opens one account, acts on it, and works submission flags', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        const url = new URL(request.url);
        seen.push(`${request.method} ${url.pathname}${url.search}`);
        if (request.method === 'POST') seen.push(JSON.stringify(await request.json()));
        return json({ id: 'x', items: [], total: 0, demo: true });
      },
    });
    const api = adminApi(client);
    expect(await api.people({ q: 'amara', status: 'active' })).toMatchObject({ ok: true });
    expect(await api.people()).toMatchObject({ ok: true });
    expect(await api.person('mem-1')).toMatchObject({ ok: true });
    expect(
      await api.actOnPerson('mem-1', { action: 'restrict', reason: 'Repeated spam posts.' }),
    ).toMatchObject({ ok: true });
    expect(await api.submissionFlags()).toMatchObject({ ok: true });
    expect(
      await api.decideSubmissionFlag('sf-1', {
        decision: 'end_access',
        reason: 'Withdrawn by the creator.',
      }),
    ).toMatchObject({ ok: true });
    expect(seen).toEqual([
      'GET /admin/v1/people?q=amara&status=active',
      'GET /admin/v1/people',
      'GET /admin/v1/people/mem-1',
      'POST /admin/v1/people/mem-1/action',
      '{"action":"restrict","reason":"Repeated spam posts."}',
      'GET /admin/v1/submission-flags',
      'POST /admin/v1/submission-flags/sf-1/decision',
      '{"decision":"end_access","reason":"Withdrawn by the creator."}',
    ]);
  });

  it('reads partner seats, removes one, and works rights complaints', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        seen.push(`${request.method} ${new URL(request.url).pathname}`);
        if (request.method === 'POST') seen.push(JSON.stringify(await request.json()));
        return json({ id: 'x', items: [], demo: true });
      },
    });
    const api = adminApi(client);
    expect(await api.partnerOrganizations()).toMatchObject({ ok: true });
    expect(await api.partnerOrganization('org-1')).toMatchObject({ ok: true });
    expect(
      await api.removePartnerSeat('org-1', { seatId: 'seat-1', reason: 'Left the company.' }),
    ).toMatchObject({ ok: true });
    expect(await api.rightsComplaints()).toMatchObject({ ok: true });
    expect(
      await api.decideRightsComplaint('rc-1', { decision: 'reject', reason: 'Not the same work.' }),
    ).toMatchObject({ ok: true });
    expect(seen).toEqual([
      'GET /admin/v1/partner-organizations',
      'GET /admin/v1/partner-organizations/org-1',
      'POST /admin/v1/partner-organizations/org-1/seat-removal',
      '{"seatId":"seat-1","reason":"Left the company."}',
      'GET /admin/v1/rights-complaints',
      'POST /admin/v1/rights-complaints/rc-1/decision',
      '{"decision":"reject","reason":"Not the same work."}',
    ]);
  });

  it('works the operational modules', async () => {
    const seen: string[] = [];
    const client = createApiClient('http://api.test', {
      fetch: async (request: Request) => {
        seen.push(`${request.method} ${new URL(request.url).pathname}`);
        return json({ id: 'x', items: [], groups: [], members: [], checks: [], demo: true });
      },
    });
    const api = adminApi(client);
    const reason = 'Checked against the record.';
    const draft = {
      title: 'A title',
      body: 'A body that is long enough.',
      audience: 'everyone',
    } as const;
    const results = await Promise.all([
      api.profileReviews(),
      api.decideProfileReview('pr-1', { decision: 'hide', reason }),
      api.supportRequests(),
      api.decideSupportRequest('sr-1', { decision: 'resolve', reason }),
      api.announcements(),
      api.draftAnnouncement(draft),
      api.publishAnnouncement('an-1'),
      api.withdrawAnnouncement('an-1', { reason }),
      api.insights(),
      api.systemStatus(),
      api.staffDirectory(),
      api.settings(),
    ]);
    expect(results.every((result) => result.ok)).toBe(true);
    expect(seen.sort()).toEqual(
      [
        'GET /admin/v1/profile-reviews',
        'POST /admin/v1/profile-reviews/pr-1/decision',
        'GET /admin/v1/support-requests',
        'POST /admin/v1/support-requests/sr-1/decision',
        'GET /admin/v1/announcements',
        'POST /admin/v1/announcements',
        'POST /admin/v1/announcements/an-1/publication',
        'POST /admin/v1/announcements/an-1/withdrawal',
        'GET /admin/v1/insights',
        'GET /admin/v1/system',
        'GET /admin/v1/staff',
        'GET /admin/v1/settings',
      ].sort(),
    );
  });
});
