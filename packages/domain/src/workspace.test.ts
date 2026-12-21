import { describe, expect, it } from 'vitest';
import { staffPermissions } from './staff';
import {
  isSeatRole,
  isWorkspaceSection,
  listingRuling,
  seatCan,
  seatPermissions,
  seatRolePermissions,
  seatRoleLabel,
  seatRoles,
  seatUsage,
  sectionsFor,
  summarizeWorkspace,
  type SeatRole,
  type WorkspaceListing,
} from './workspace';

const roles = seatRoles.map((role) => role.key);

describe('seat permissions', () => {
  it('the owner holds everything, and only the owner manages the plan', () => {
    expect(seatRolePermissions.owner).toEqual(seatPermissions);
    for (const role of roles) expect(seatCan(role, 'plan.manage')).toBe(role === 'owner');
  });

  it('each seat holds no more than the one above it', () => {
    const order: SeatRole[] = ['owner', 'admin', 'recruiter', 'reviewer'];
    for (let i = 1; i < order.length; i += 1) {
      for (const permission of seatRolePermissions[order[i]!]) {
        expect(seatCan(order[i - 1]!, permission)).toBe(true);
      }
    }
  });

  it('only Admin and Owner manage the team, verification and publishing', () => {
    for (const permission of [
      'team.read',
      'team.manage',
      'verification.read',
      'verification.submit',
      'listings.publish',
      'profile.edit',
    ] as const) {
      expect(roles.filter((role) => seatCan(role, permission))).toEqual(['owner', 'admin']);
    }
  });

  it('a reviewer reads but never edits, decides or contacts candidates', () => {
    expect(seatRolePermissions.reviewer.every((permission) => permission.endsWith('.read'))).toBe(
      true,
    );
    expect(seatCan('reviewer', 'candidates.message')).toBe(false);
    expect(seatCan('recruiter', 'candidates.message')).toBe(true);
  });

  it('shares no permission name with agency staff, so a seat can never read as admin access', () => {
    const staff = new Set<string>(staffPermissions);
    expect(seatPermissions.filter((permission) => staff.has(permission))).toEqual([]);
  });

  it('recognises only real seat roles and sections', () => {
    expect(isSeatRole('admin')).toBe(true);
    expect(isSeatRole('agency_owner')).toBe(false);
    expect(isSeatRole(undefined)).toBe(false);
    expect(seatRoleLabel('recruiter')).toBe('Recruiter');
    expect(isWorkspaceSection('team')).toBe(true);
    expect(isWorkspaceSection('billing')).toBe(false);
  });

  it('shows each seat only the sections it may open', () => {
    const keys = (role: Parameters<typeof sectionsFor>[0]) => sectionsFor(role).map((s) => s.key);
    expect(keys('owner')).toEqual(expect.arrayContaining(['verification', 'team']));
    expect(keys('reviewer')).not.toEqual(expect.arrayContaining(['verification']));
    expect(keys('reviewer')).not.toEqual(expect.arrayContaining(['team']));
    expect(keys('recruiter')).not.toEqual(expect.arrayContaining(['team']));
  });
});

describe('listingRuling', () => {
  const draft = { state: 'draft' as const, kind: 'casting_call' as const };

  it('nobody publishes directly: a draft is sent to the agency, by an Admin or Owner', () => {
    expect(listingRuling(draft, 'admin', true)).toMatchObject({ canEdit: true, canSubmit: true });
    expect(listingRuling(draft, 'owner', true).canSubmit).toBe(true);
    const recruiter = listingRuling(draft, 'recruiter', true);
    expect(recruiter).toMatchObject({ canEdit: true, canSubmit: false });
    expect(recruiter.note).toContain('Admin or Owner');
    expect(listingRuling(draft, 'reviewer', true)).toMatchObject({
      canEdit: false,
      canSubmit: false,
    });
  });

  it('an unverified organization cannot send a casting call, whoever asks', () => {
    for (const role of roles) {
      const ruling = listingRuling(draft, role, false);
      expect(ruling.canSubmit).toBe(false);
      expect(ruling.note).toContain('until the organization is verified');
    }
  });

  it('an unverified organization may still ask for collaborators', () => {
    const collaboration = { state: 'draft' as const, kind: 'collaboration' as const };
    expect(listingRuling(collaboration, 'owner', false).canSubmit).toBe(true);
    expect(listingRuling(collaboration, 'recruiter', false).canSubmit).toBe(false);
  });

  it('a listing with the agency is locked for everyone', () => {
    for (const role of roles) {
      expect(listingRuling({ ...draft, state: 'in_review' }, role, true)).toMatchObject({
        canEdit: false,
        canSubmit: false,
      });
    }
  });

  it('a published listing can be changed only by seats that edit, and a closed one by nobody', () => {
    expect(listingRuling({ ...draft, state: 'published' }, 'recruiter', true).canEdit).toBe(true);
    expect(listingRuling({ ...draft, state: 'published' }, 'reviewer', true).canEdit).toBe(false);
    expect(listingRuling({ ...draft, state: 'closed' }, 'owner', true).canEdit).toBe(false);
  });
});

describe('workspace numbers', () => {
  const listing = (
    state: WorkspaceListing['state'],
    applicants: WorkspaceListing['applicants'],
  ): WorkspaceListing => ({
    id: `l-${state}`,
    opportunityId: null,
    title: 'T',
    kind: 'casting_call',
    state,
    updatedAt: '2026-12-21T10:00:00.000Z',
    applicants,
  });

  it('counts listings by state and adds up applicants', () => {
    expect(
      summarizeWorkspace([
        listing('published', { total: 10, unreviewed: 4, shortlisted: 2 }),
        listing('published', { total: 3, unreviewed: 1, shortlisted: 0 }),
        listing('draft', { total: 0, unreviewed: 0, shortlisted: 0 }),
        listing('in_review', { total: 0, unreviewed: 0, shortlisted: 0 }),
        listing('closed', { total: 8, unreviewed: 0, shortlisted: 3 }),
      ]),
    ).toEqual({ published: 2, drafts: 1, inReview: 1, closed: 1, unreviewed: 5, shortlisted: 5 });
  });

  it('reports no applicant numbers when they were withheld', () => {
    expect(summarizeWorkspace([listing('published', null)])).toMatchObject({
      published: 1,
      unreviewed: null,
      shortlisted: null,
    });
    expect(summarizeWorkspace([])).toMatchObject({ published: 0, unreviewed: 0 });
  });

  it('invited seats count against the limit', () => {
    expect(seatUsage({ seats: [1, 2, 3], seatLimit: 5 })).toEqual({
      used: 3,
      limit: 5,
      remaining: 2,
    });
    expect(seatUsage({ seats: [1, 2, 3], seatLimit: 2 }).remaining).toBe(0);
  });
});
