// ADMIN PREVIEW MODE. Not security. Staff sign-in (separate from member sign-in, with
// mandatory two-factor) is not built yet, so in local and test environments only, the
// staff identity is taken from a request header. This lets the owner review the admin
// app and lets tests exercise the real permission rules. The API refuses to start with
// preview mode on in staging or production (packages/domain/src/env.ts).
import type { FastifyRequest } from 'fastify';
import {
  ADMIN_PREVIEW_ROLE_HEADER,
  rolePermissions,
  staffRoleSchema,
  staffRoles,
  type StaffIdentity,
  type StaffRole,
} from '@film/domain';

export const PREVIEW_ROLE_HEADER = ADMIN_PREVIEW_ROLE_HEADER;

const names: Record<StaffRole, string> = {
  owner: 'Riley Morgan',
  administrator: 'Sana Iqbal',
  verification_officer: 'Theo Lindqvist',
  moderator: 'Mei Tanaka',
  support_agent: 'Callum Reid',
  analyst: 'Ines Duarte',
  editor: 'Joss Abara',
};

/** The synthetic staff member for a role. */
export function previewStaff(role: StaffRole): StaffIdentity {
  return {
    id: `preview-${role}`,
    name: `${names[role]} (preview)`,
    role,
    permissions: [...rolePermissions[role]],
    preview: true,
  };
}

export const previewRoles = staffRoles.map((role) => role.key);

export function resolvePreviewStaff(request: FastifyRequest): StaffIdentity | null {
  const header = request.headers[PREVIEW_ROLE_HEADER];
  const parsed = staffRoleSchema.safeParse(Array.isArray(header) ? header[0] : header);
  return parsed.success ? previewStaff(parsed.data) : null;
}
