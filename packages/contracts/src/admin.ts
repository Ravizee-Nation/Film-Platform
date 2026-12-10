import type { ApiClient, ApiSchemas } from './client';

export type StaffIdentity = ApiSchemas['StaffIdentity'];
export type AdminOverview = ApiSchemas['AdminOverview'];
export type VerificationList = ApiSchemas['VerificationList'];
export type VerificationCase = ApiSchemas['VerificationCase'];
export type VerificationDecision = ApiSchemas['VerificationDecision'];
export type AuditPage = ApiSchemas['AuditResponse'];
export type AuditEntry = ApiSchemas['AuditEntry'];

/** Why an admin call did not return data. Screens map each to its own state. */
export type AdminFailure =
  'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'invalid' | 'unavailable';
export type AdminResult<T> = { ok: true; data: T } | { ok: false; reason: AdminFailure };

const reasons: Record<number, AdminFailure> = {
  400: 'invalid',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
};

async function call<T>(
  run: () => Promise<{ data?: T; response: Response }>,
): Promise<AdminResult<T>> {
  try {
    const { data, response } = await run();
    if (data !== undefined) return { ok: true, data };
    return { ok: false, reason: reasons[response.status] ?? 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Typed calls to the agency admin API. None of them throws. */
export function adminApi(client: ApiClient) {
  return {
    me: () => call<StaffIdentity>(() => client.GET('/admin/v1/me')),
    overview: () => call<AdminOverview>(() => client.GET('/admin/v1/overview')),
    verificationCases: () =>
      call<VerificationList>(() => client.GET('/admin/v1/verification-cases')),
    decideVerification: (id: string, body: VerificationDecision) =>
      call<VerificationCase>(() =>
        client.POST('/admin/v1/verification-cases/{id}/decision', {
          params: { path: { id } },
          body,
        }),
      ),
    auditLog: (query: { cursor?: string; limit?: number } = {}) =>
      call<AuditPage>(() => client.GET('/admin/v1/audit-log', { params: { query } })),
  };
}
