import { describe, expect, it } from 'vitest';
import { parseApiEnv } from './env';
import {
  adminModules,
  formatWaiting,
  modulesFor,
  reasonSchema,
  rolePermissions,
  staffCan,
  staffPermissions,
  staffRoles,
  type StaffRole,
} from './staff';

const roles = staffRoles.map((role) => role.key);

describe('staff permissions', () => {
  it('every role has a permission list made only of known permissions', () => {
    for (const role of roles) {
      for (const permission of rolePermissions[role])
        expect(staffPermissions).toContain(permission);
    }
  });

  it('only the owner manages staff roles and settings', () => {
    for (const role of roles) {
      expect(staffCan(role, 'staff.manage'), role).toBe(role === 'owner');
      expect(staffCan(role, 'settings.manage'), role).toBe(role === 'owner');
    }
  });

  it('the administrator holds everything except staff and settings management', () => {
    expect(rolePermissions.administrator).toHaveLength(staffPermissions.length - 2);
  });

  it('the analyst is read-only and sees no personal records or audit entries', () => {
    expect([...rolePermissions.analyst].sort()).toEqual([
      'insights.read',
      'overview.read',
      'system.read',
    ]);
  });

  it.each<[StaffRole, string, boolean]>([
    ['verification_officer', 'organizations.verify', true],
    ['verification_officer', 'reports.review', false],
    ['verification_officer', 'people.read', false],
    ['moderator', 'reports.review', true],
    ['moderator', 'ip.review', true],
    ['moderator', 'organizations.verify', false],
    ['support_agent', 'people.read', true],
    ['support_agent', 'people.act', false],
    ['editor', 'news.publish', true],
    ['editor', 'people.read', false],
    ['moderator', 'audit.read_all', false],
    ['administrator', 'audit.read_all', true],
  ])('%s %s: %s', (role, permission, expected) => {
    expect(staffCan(role, permission as never)).toBe(expected);
  });

  it('everyone who can act can read their own audit trail', () => {
    for (const role of roles) {
      const acts = rolePermissions[role].some(
        (p) => !p.endsWith('.read') && !p.startsWith('audit.'),
      );
      if (acts) expect(staffCan(role, 'audit.read_own'), role).toBe(true);
    }
  });
});

describe('admin modules', () => {
  it('cover the fifteen required modules, the audit view, appeals and partner status, with unique paths', () => {
    expect(adminModules.length).toBe(18);
    expect(new Set(adminModules.map((module) => module.path)).size).toBe(adminModules.length);
    for (const module of adminModules) expect(staffPermissions).toContain(module.permission);
  });

  it('a role sees only the modules it has permission for', () => {
    expect(modulesFor(rolePermissions.analyst).map((m) => m.key)).toEqual([
      'overview',
      'insights',
      'system',
    ]);
    expect(modulesFor(rolePermissions.owner)).toHaveLength(adminModules.length);
    expect(modulesFor([])).toEqual([]);
  });
});

describe('reasons and waiting times', () => {
  it('a reason must be at least 10 characters after trimming', () => {
    expect(reasonSchema.safeParse('  too short ').success).toBe(false);
    expect(reasonSchema.parse('  Company record and domain verified.  ')).toBe(
      'Company record and domain verified.',
    );
  });

  it('formats waiting times', () => {
    expect(formatWaiting(0.4)).toBe('under 1h');
    expect(formatWaiting(6)).toBe('6h');
    expect(formatWaiting(52)).toBe('2d 4h');
  });
});

describe('ADMIN_PREVIEW', () => {
  const base = { DATABASE_URL: 'postgres://u:p@localhost:5432/db' };
  it('defaults to on only in local and test', () => {
    expect(parseApiEnv({ ...base, APP_ENV: 'local' }).ADMIN_PREVIEW).toBe('on');
    expect(parseApiEnv({ ...base, APP_ENV: 'test' }).ADMIN_PREVIEW).toBe('on');
    expect(parseApiEnv({ ...base, APP_ENV: 'staging' }).ADMIN_PREVIEW).toBe('off');
    expect(parseApiEnv({ ...base, APP_ENV: 'production' }).ADMIN_PREVIEW).toBe('off');
  });
  it('is refused in staging and production', () => {
    expect(() => parseApiEnv({ ...base, APP_ENV: 'staging', ADMIN_PREVIEW: 'on' })).toThrow(
      /ADMIN_PREVIEW/,
    );
    expect(() => parseApiEnv({ ...base, APP_ENV: 'production', ADMIN_PREVIEW: 'on' })).toThrow(
      /ADMIN_PREVIEW/,
    );
  });
});
