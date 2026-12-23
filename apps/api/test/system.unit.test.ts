import { errorResponseSchema, healthResponseSchema, metaResponseSchema } from '@film/domain';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_VERSION } from '../src/app';
import { createTestApp, fakeDatabase } from './helpers';

let app: Awaited<ReturnType<typeof createTestApp>> | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('system routes', () => {
  it('GET /health returns ok without touching the database', async () => {
    const ping = vi.fn();
    app = await createTestApp({ database: fakeDatabase({ ping }) });
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(healthResponseSchema.parse(response.json())).toEqual({ status: 'ok' });
    expect(ping).not.toHaveBeenCalled();
  });

  it('GET /ready returns 200 when the database answers', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/ready' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', checks: { database: 'ok' } });
  });

  it('GET /ready returns 503 when the database is down', async () => {
    app = await createTestApp({
      database: fakeDatabase({ ping: async () => Promise.reject(new Error('connection refused')) }),
    });
    const response = await app.inject({ method: 'GET', url: '/ready' });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: 'unavailable', checks: { database: 'error' } });
  });

  it('GET /v1/meta reports version, environment and minimum client version', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/v1/meta' });
    expect(response.statusCode).toBe(200);
    expect(metaResponseSchema.parse(response.json())).toEqual({
      apiVersion: API_VERSION,
      environment: 'test',
      minimumClientVersion: '0.1.0',
    });
  });

  it('closes the database when the app closes', async () => {
    const close = vi.fn(async () => {});
    const local = await createTestApp({ database: fakeDatabase({ close }) });
    await local.close();
    expect(close).toHaveBeenCalledOnce();
  });

  it('describes every route in the OpenAPI document', async () => {
    app = await createTestApp();
    const spec = app.swagger() as {
      paths: Record<string, unknown>;
      components: { schemas: Record<string, unknown> };
    };
    expect(Object.keys(spec.paths).sort()).toEqual([
      '/admin/v1/announcements',
      '/admin/v1/announcements/{id}/publication',
      '/admin/v1/announcements/{id}/withdrawal',
      '/admin/v1/appeals',
      '/admin/v1/appeals/{id}/decision',
      '/admin/v1/audit-log',
      '/admin/v1/content-reports',
      '/admin/v1/content-reports/{id}/decision',
      '/admin/v1/insights',
      '/admin/v1/listing-reviews',
      '/admin/v1/listing-reviews/{id}/decision',
      '/admin/v1/me',
      '/admin/v1/overview',
      '/admin/v1/partner-organizations',
      '/admin/v1/partner-organizations/{id}',
      '/admin/v1/partner-organizations/{id}/seat-removal',
      '/admin/v1/partner-status-requests',
      '/admin/v1/partner-status-requests/{id}/decision',
      '/admin/v1/people',
      '/admin/v1/people/{id}',
      '/admin/v1/people/{id}/action',
      '/admin/v1/profile-reviews',
      '/admin/v1/profile-reviews/{id}/decision',
      '/admin/v1/rights-complaints',
      '/admin/v1/rights-complaints/{id}/decision',
      '/admin/v1/settings',
      '/admin/v1/staff',
      '/admin/v1/submission-flags',
      '/admin/v1/submission-flags/{id}/decision',
      '/admin/v1/support-requests',
      '/admin/v1/support-requests/{id}/decision',
      '/admin/v1/system',
      '/admin/v1/verification-cases',
      '/admin/v1/verification-cases/{id}/decision',
      '/health',
      '/ready',
      '/v1/account/sample',
      '/v1/applications/sample',
      '/v1/applications/sample/{id}',
      '/v1/connections/sample',
      '/v1/discover',
      '/v1/feed',
      '/v1/feed/{id}',
      '/v1/investor/sample',
      '/v1/investor/sample/projects/{projectId}',
      '/v1/messages/sample',
      '/v1/messages/sample/{id}',
      '/v1/meta',
      '/v1/notifications/sample',
      '/v1/opportunities',
      '/v1/opportunities/{id}',
      '/v1/organizations/{id}',
      '/v1/people/{id}',
      '/v1/projects/{id}',
      '/v1/studio/sample',
      '/v1/studio/sample/pitch-requests',
      '/v1/studio/sample/sharing',
      '/v1/workspace/sample',
      '/v1/workspace/sample/{organizationId}',
      '/v1/workspace/sample/{organizationId}/inbox',
      '/v1/workspace/sample/{organizationId}/inbox/{threadId}',
      '/v1/workspace/sample/{organizationId}/listings/{listingId}/applicants',
      '/v1/workspace/sample/{organizationId}/listings/{listingId}/applicants/{applicantId}',
      '/v1/workspace/sample/{organizationId}/reports',
      '/v1/workspace/sample/{organizationId}/shortlists',
      '/v1/workspace/sample/{organizationId}/shortlists/{shortlistId}',
    ]);
    expect(spec.components.schemas).toHaveProperty('ErrorResponse');
  });

  it('unknown routes return the standard 404 error', async () => {
    app = await createTestApp();
    const response = await app.inject({ method: 'GET', url: '/nope' });
    expect(response.statusCode).toBe(404);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
  });
});
