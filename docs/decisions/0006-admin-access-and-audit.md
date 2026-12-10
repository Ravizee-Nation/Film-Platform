# ADR 0006: Agency admin access and audit

- Status: Proposed (implemented on the slice 3 branch; awaiting owner approval)
- Date: 2026-12-10

## Decision

- The agency admin is a **separate web app** (`apps/admin`) that calls the API only from its server.
  The browser never holds the API address or a staff credential.
- Every route under `/admin/` must declare `{ staff: <permission> }`. The API refuses to start if an
  admin route declares anything else, or if a staff permission is used outside `/admin/`.
- Staff roles and permissions live in `packages/domain/src/staff.ts`. A staff identity is resolved
  by the server; permissions come from the role, never from the request. Nothing a member, partner
  seat or investor holds is consulted, so member accounts cannot gain admin access.
- Decisions require a reason and are written to `audit_log` **before** they take effect. If the
  record cannot be stored, the decision is not applied. Refused attempts by known staff are recorded.
- `audit_log` is append-only: a database trigger rejects UPDATE, DELETE and TRUNCATE.
- Until staff sign-in exists, **preview mode** (`ADMIN_PREVIEW`) supplies the staff role from a
  header in local and test environments only. The API refuses to start with it on in staging or
  production. With it off, every admin route returns 401.

## Consequences

- The permission model can be reviewed and tested now; only the identity source is a stand-in.
- Staff sign-in (separate from member sign-in, with mandatory two-factor) replaces the preview
  resolver in one place (`registerAccessPolicy({ resolveStaff })`) and depends on D7.
- Open: audit retention period; a second-approver rule for destructive bulk actions; whether
  reading sensitive records should itself be audited.
