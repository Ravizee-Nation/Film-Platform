import type { Workspace, WorkspaceMemberships } from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Memberships } from './Memberships';
import { Dashboard, Listings, OrganizationProfile, Team, Verification } from './Sections';
import { WorkspaceShell, workspaceHref } from './WorkspaceShell';

const now = new Date('2026-12-21T12:00:00.000Z');
const organization = {
  id: 'org-harbor-lane',
  name: 'Harbor Lane Casting',
  kind: 'Casting company',
  location: 'Liverpool',
  about: 'Casting for television drama.',
  verified: true,
};
const applicants = { total: 12, unreviewed: 5, shortlisted: 2 };

/** A workspace as the server would prepare it for a seat: hidden parts are absent, not masked. */
function workspaceFor(viewingAs: SeatRole, overrides: Partial<Workspace> = {}): Workspace {
  const permissions = [...seatRolePermissions[viewingAs]];
  const can = (permission: string) => permissions.includes(permission as never);
  return {
    viewer: { name: 'Maya Collins' },
    organization,
    seat: 'admin',
    viewingAs,
    permissions,
    listings: [
      {
        id: 'lst-1',
        opportunityId: 'opp-1',
        title: 'Series regular',
        kind: 'casting_call',
        state: 'published',
        deadline: '2027-01-10',
        updatedAt: '2026-12-20T12:00:00.000Z',
        applicants: can('applicants.read') ? applicants : null,
      },
      {
        id: 'lst-2',
        opportunityId: null,
        title: 'Market scene extras',
        kind: 'casting_call',
        state: 'draft',
        updatedAt: '2026-12-21T09:00:00.000Z',
        applicants: can('applicants.read') ? { total: 0, unreviewed: 0, shortlisted: 0 } : null,
      },
    ],
    verification: can('verification.read')
      ? {
          state: 'verified',
          submittedAt: '2026-11-01T10:00:00.000Z',
          decidedAt: '2026-11-03T10:00:00.000Z',
          requirements: [
            { label: 'Registered business details', provided: true },
            { label: 'Proof of authority', provided: false },
          ],
          note: 'Verified by the agency.',
        }
      : null,
    team: can('team.read')
      ? {
          seatLimit: 3,
          seats: [
            { id: 's1', name: 'Maya Collins', role: 'admin', status: 'active', you: true },
            { id: 's2', name: 'Tom Reyes', role: 'recruiter', status: 'invited', you: false },
          ],
        }
      : null,
    synthetic: true,
    ...overrides,
  };
}

describe('workspace addresses', () => {
  it('keeps the viewpoint in the address only when it differs from the real seat', () => {
    expect(workspaceHref('org-1', 'dashboard', 'admin', 'admin')).toBe('/workspace/org-1');
    expect(workspaceHref('org-1', 'team', 'admin', 'admin')).toBe('/workspace/org-1/team');
    expect(workspaceHref('org-1', 'listings', 'reviewer', 'admin')).toBe(
      '/workspace/org-1/listings?as=reviewer',
    );
  });
});

describe('Memberships', () => {
  const page: WorkspaceMemberships = {
    viewer: { name: 'Maya Collins' },
    memberships: [
      { organization, seat: 'admin', synthetic: true },
      {
        organization: { ...organization, id: 'org-asante', name: 'Asante Films', verified: false },
        seat: 'reviewer',
        synthetic: true,
      },
    ],
  };

  it('lists every organization with its seat and verification, and says it is fictional', () => {
    render(<Memberships page={page} />);
    expect(screen.getByRole('note')).toHaveTextContent(
      /Maya Collins and these organizations are fictional/,
    );
    const rows = within(screen.getByRole('list', { name: 'Your organizations' }));
    expect(rows.getByRole('link', { name: 'Harbor Lane Casting' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane',
    );
    expect(rows.getByText('Your seat: Admin')).toBeInTheDocument();
    expect(rows.getByText('Your seat: Reviewer')).toBeInTheDocument();
    expect(rows.getByText('Not verified')).toBeInTheDocument();
  });

  it('explains an empty list', () => {
    render(<Memberships page={{ ...page, memberships: [] }} />);
    expect(
      screen.getByRole('heading', { name: 'You are not part of an organization' }),
    ).toBeInTheDocument();
  });
});

describe('WorkspaceShell', () => {
  it('shows only the sections the seat holds, and no controls that change anything', () => {
    render(
      <WorkspaceShell workspace={workspaceFor('reviewer')} current="dashboard">
        <p>body</p>
      </WorkspaceShell>,
    );
    const sections = within(screen.getByRole('navigation', { name: 'Workspace sections' }));
    expect(sections.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Listings',
      'Shortlists',
      'Organization profile',
    ]);
    expect(sections.getByRole('link', { name: 'Listings' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings?as=reviewer',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('labels the viewpoint switcher as a demonstration aid, not access control', () => {
    render(
      <WorkspaceShell workspace={workspaceFor('admin')} current="team">
        <p>body</p>
      </WorkspaceShell>,
    );
    expect(
      screen.getByRole('heading', { name: 'Harbor Lane Casting: Team and seats' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/A demonstration aid, not access control/)).toBeInTheDocument();
    const viewpoint = within(screen.getByRole('navigation', { name: 'Demonstration viewpoint' }));
    expect(viewpoint.getByRole('link', { name: 'Admin (your seat)' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/team',
    );
    expect(viewpoint.getByRole('link', { name: 'Reviewer' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/team?as=reviewer',
    );
  });
});

describe('Dashboard', () => {
  it('counts listings and applicants for a seat that may see them', () => {
    render(<Dashboard workspace={workspaceFor('admin')} />);
    const figures = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(figures).toContain('1Published listings');
    expect(figures).toContain('5Applicants to review');
    expect(screen.getByText('Verified by the agency.')).toBeInTheDocument();
  });

  it('says what a seat is not shown instead of showing zero', () => {
    const hidden = workspaceFor('reviewer', {
      listings: workspaceFor('reviewer').listings.map((l) => ({ ...l, applicants: null })),
    });
    render(<Dashboard workspace={hidden} />);
    expect(screen.getAllByText('Not shown to your seat')).toHaveLength(2);
    expect(
      screen.getByText(/Verification details are not shown to a Reviewer seat/),
    ).toBeInTheDocument();
  });
});

describe('Listings', () => {
  it('shows state, applicants and what the seat may do next, linking only public listings', () => {
    render(<Listings workspace={workspaceFor('admin')} now={now} />);
    expect(screen.getByRole('link', { name: 'Series regular' })).toHaveAttribute(
      'href',
      '/opportunities/opp-1',
    );
    expect(screen.queryByRole('link', { name: 'Market scene extras' })).not.toBeInTheDocument();
    expect(screen.getByText('12 applicants · 5 to review · 2 shortlisted')).toBeInTheDocument();
    expect(screen.getByText('Ready to send to the agency for approval.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('tells a recruiter who sends listings for approval', () => {
    render(<Listings workspace={workspaceFor('recruiter')} now={now} />);
    expect(
      screen.getByText('An Admin or Owner sends listings to the agency for approval.'),
    ).toBeInTheDocument();
  });

  it('holds back hiring listings until the organization is verified', () => {
    const unverified = workspaceFor('admin', {
      organization: { ...organization, verified: false },
    });
    render(<Listings workspace={unverified} now={now} />);
    expect(
      screen.getByText('Cannot be sent for approval until the organization is verified.'),
    ).toBeInTheDocument();
  });

  it('explains an empty list', () => {
    render(<Listings workspace={workspaceFor('admin', { listings: [] })} now={now} />);
    expect(screen.getByRole('heading', { name: 'No listings yet' })).toBeInTheDocument();
  });
});

describe('restricted sections', () => {
  it('shows verification and team to an admin', () => {
    render(
      <>
        <Verification workspace={workspaceFor('admin')} />
        <Team workspace={workspaceFor('admin')} />
      </>,
    );
    expect(screen.getByText('Still needed')).toBeInTheDocument();
    expect(screen.getByText('2 of 3 seats in use. 1 seat is free.')).toBeInTheDocument();
    expect(screen.getByText('Maya Collins (you)')).toBeInTheDocument();
    expect(screen.getByText('Invited')).toBeInTheDocument();
  });

  it('tells a reviewer plainly that their seat cannot see them', () => {
    render(
      <>
        <Verification workspace={workspaceFor('reviewer')} />
        <Team workspace={workspaceFor('reviewer')} />
      </>,
    );
    expect(
      screen.getByRole('heading', { name: 'Your seat cannot see verification details' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Your seat cannot see the team and its seats' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Tom Reyes')).not.toBeInTheDocument();
  });

  it('tells each seat whether it may edit the profile', () => {
    const { unmount } = render(<OrganizationProfile workspace={workspaceFor('admin')} />);
    expect(screen.getByText(/Your seat may edit this profile/)).toBeInTheDocument();
    unmount();
    render(<OrganizationProfile workspace={workspaceFor('reviewer')} />);
    expect(screen.getByText(/An Admin or Owner edits it/)).toBeInTheDocument();
  });
});

describe('a page inside a section', () => {
  it('has its own heading, a way back, and viewpoint links that stay on the page', () => {
    render(
      <WorkspaceShell
        workspace={workspaceFor('admin')}
        current="listings"
        page={{
          title: 'New listing',
          path: '/workspace/org-harbor-lane/listings/new',
          back: {
            label: 'Harbor Lane Casting: Listings',
            href: '/workspace/org-harbor-lane/listings',
          },
        }}
      >
        <p>body</p>
      </WorkspaceShell>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New listing');
    expect(screen.getByRole('link', { name: 'Harbor Lane Casting: Listings' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings',
    );
    const sections = within(screen.getByRole('navigation', { name: 'Workspace sections' }));
    expect(sections.getByRole('link', { name: 'Listings' })).not.toHaveAttribute('aria-current');
    const viewpoint = within(screen.getByRole('navigation', { name: 'Demonstration viewpoint' }));
    expect(viewpoint.getByRole('link', { name: 'Reviewer' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/new?as=reviewer',
    );
  });
});
