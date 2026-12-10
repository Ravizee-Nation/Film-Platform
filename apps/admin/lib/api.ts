import { adminApi, createApiClient } from '@film/contracts';
import { ADMIN_PREVIEW_ROLE_HEADER, staffRoleSchema, type StaffRole } from '@film/domain';
import { cookies } from 'next/headers';

export const PREVIEW_COOKIE = 'admin_preview_role';

/** Server-only: the browser never talks to the API or learns its address. */
function apiBaseUrl(): string {
  return process.env.API_URL ?? 'http://localhost:4000';
}

/**
 * Whether this admin app offers the preview role picker. The API decides
 * independently whether to honour it, and refuses to in staging and production.
 */
export function previewEnabled(): boolean {
  return process.env.ADMIN_PREVIEW === 'on';
}

export async function previewRole(): Promise<StaffRole | undefined> {
  if (!previewEnabled()) return undefined;
  const parsed = staffRoleSchema.safeParse((await cookies()).get(PREVIEW_COOKIE)?.value);
  return parsed.success ? parsed.data : undefined;
}

/** Typed admin API calls made as the current staff member. */
export async function staffApi() {
  const role = await previewRole();
  return adminApi(
    createApiClient(apiBaseUrl(), {
      headers: role ? { [ADMIN_PREVIEW_ROLE_HEADER]: role } : {},
      fetch: (request: Request) =>
        fetch(request, { cache: 'no-store', signal: AbortSignal.timeout(5000) }),
    }),
  );
}
