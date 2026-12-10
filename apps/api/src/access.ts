import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { buildError, staffCan, type StaffIdentity, type StaffPermission } from '@film/domain';

/**
 * Every route must declare who may call it. Undeclared routes fail at startup,
 * so access control can never be forgotten.
 *
 * `{ staff: permission }` is the agency admin level. It is independent of member
 * access: only a staff identity resolved by the server can satisfy it, and nothing a
 * member, partner seat or investor holds is ever consulted.
 */
export type RouteAccess =
  'public' | 'authenticated' | { entitlement: string } | { staff: StaffPermission };

declare module 'fastify' {
  interface FastifyContextConfig {
    access?: RouteAccess;
  }
  interface FastifyRequest {
    /** Set only on admin routes, after the staff permission check passed. */
    staff?: StaffIdentity;
  }
}

export const ADMIN_PREFIX = '/admin/';

export class MissingRouteAccessError extends Error {
  constructor(method: string | string[], url: string) {
    super(`Route ${String(method)} ${url} has no access declaration (config.access).`);
    this.name = 'MissingRouteAccessError';
  }
}

export class AdminRouteAccessError extends Error {
  constructor(method: string | string[], url: string, problem: string) {
    super(`Route ${String(method)} ${url}: ${problem}`);
    this.name = 'AdminRouteAccessError';
  }
}

export interface AccessPolicyOptions {
  /**
   * Resolves the staff member making an admin request, or null. With no resolver,
   * every admin route is refused. Real staff sign-in plugs in here; preview mode
   * (local and test only) supplies a stand-in.
   */
  resolveStaff?: (request: FastifyRequest) => StaffIdentity | null;
  /** Called when a known staff member is refused, so the attempt is audited. */
  onStaffDenied?: (
    request: FastifyRequest,
    staff: StaffIdentity,
    permission: StaffPermission,
  ) => Promise<void>;
}

const isStaffAccess = (access: RouteAccess | undefined): access is { staff: StaffPermission } =>
  typeof access === 'object' && access !== null && 'staff' in access;

export function registerAccessPolicy(
  app: FastifyInstance,
  options: AccessPolicyOptions = {},
): void {
  app.addHook('onRoute', (route) => {
    const access = (route.config as { access?: RouteAccess } | undefined)?.access;
    if (access === undefined) {
      throw new MissingRouteAccessError(route.method, route.url);
    }
    const underAdmin = route.url.startsWith(ADMIN_PREFIX);
    if (underAdmin && !isStaffAccess(access)) {
      throw new AdminRouteAccessError(
        route.method,
        route.url,
        'admin routes must declare a staff permission.',
      );
    }
    if (!underAdmin && isStaffAccess(access)) {
      throw new AdminRouteAccessError(
        route.method,
        route.url,
        `staff access is only valid under ${ADMIN_PREFIX}.`,
      );
    }
  });

  app.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    // Unknown routes fall through to the not-found handler.
    if (request.is404) return;
    const access = request.routeOptions.config.access;
    if (access === 'public') return;

    if (isStaffAccess(access)) {
      const staff = options.resolveStaff?.(request) ?? null;
      if (!staff) {
        return reply
          .code(401)
          .send(buildError('UNAUTHENTICATED', 'Staff sign-in required.', request.id));
      }
      // Permissions come from the role, never from the request.
      if (!staffCan(staff.role, access.staff)) {
        await options.onStaffDenied?.(request, staff, access.staff);
        return reply.code(403).send(
          buildError('FORBIDDEN', 'Your staff role does not allow this.', request.id, {
            permission: access.staff,
          }),
        );
      }
      request.staff = staff;
      return;
    }

    // Member sign-in is not built yet (D7), so every member route is refused.
    return reply
      .code(401)
      .send(buildError('UNAUTHENTICATED', 'Authentication required.', request.id));
  });
}
