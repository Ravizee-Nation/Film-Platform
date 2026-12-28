// Partner workspace (slice 8).
import type { SampleMembershipsResult, SampleWorkspaceResult, Workspace } from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { WorkspaceOrganizationScreen } from '../screens/WorkspaceOrganizationScreen';
import { WorkspaceScreen } from '../screens/WorkspaceScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
beforeEach(() => mockPush.mockClear());

const organization = {
  id: 'org-harbor-lane',
  name: 'Harbor Lane Casting',
  kind: 'Casting company',
  location: 'Liverpool',
  about: 'Casting for television drama.',
  verified: true,
};

/** A workspace as the server prepares it for a seat: hidden parts are absent. */
function workspaceFor(viewingAs: SeatRole): Workspace {
  const permissions = [...seatRolePermissions[viewingAs]];
  const privileged = viewingAs === 'admin' || viewingAs === 'owner';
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
        updatedAt: new Date().toISOString(),
        applicants: { total: 12, unreviewed: 5, shortlisted: 2 },
      },
      {
        id: 'lst-2',
        opportunityId: null,
        title: 'Market scene extras',
        kind: 'casting_call',
        state: 'draft',
        updatedAt: new Date().toISOString(),
        applicants: { total: 0, unreviewed: 0, shortlisted: 0 },
      },
    ],
    verification: privileged
      ? {
          state: 'verified',
          requirements: [{ label: 'Registered business details', provided: true }],
          note: 'Verified by the agency.',
        }
      : null,
    team: null,
    synthetic: true,
  };
}

const memberships: SampleMembershipsResult = {
  ok: true,
  page: {
    viewer: { name: 'Maya Collins' },
    memberships: [
      { organization, seat: 'admin', synthetic: true },
      {
        organization: { ...organization, id: 'org-asante', name: 'Asante Films', verified: false },
        seat: 'reviewer',
        synthetic: true,
      },
    ],
  },
};

describe('WorkspaceScreen', () => {
  it('lists each organization with the seat held, and opens one', async () => {
    await render(<WorkspaceScreen load={async () => memberships} />);
    expect(await screen.findByText(/these organizations are fictional/)).toBeOnTheScreen();
    expect(screen.getByText('Your seat: Reviewer')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: /Harbor Lane Casting/ }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/workspace/[id]',
      params: { id: 'org-harbor-lane' },
    });
  });

  it('explains an empty list, a closed feature and a failed load', async () => {
    const empty: SampleMembershipsResult = {
      ok: true,
      page: { ...memberships.page, memberships: [] },
    };
    const first = await render(<WorkspaceScreen load={async () => empty} />);
    expect(await screen.findByText('You are not part of an organization')).toBeOnTheScreen();
    await first.unmount();

    const second = await render(
      <WorkspaceScreen load={async () => ({ ok: false, reason: 'not_found' })} />,
    );
    expect(await screen.findByText('Organization workspaces are not open yet')).toBeOnTheScreen();
    await second.unmount();

    let calls = 0;
    await render(
      <WorkspaceScreen
        load={async () => (++calls === 1 ? { ok: false, reason: 'unavailable' } : memberships)}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Your seat: Admin')).toBeOnTheScreen();
  });
});

describe('WorkspaceOrganizationScreen', () => {
  const props = {
    id: 'org-harbor-lane',
    onBack: jest.fn(),
    onOpenOpportunity: jest.fn(),
    onOpenApplicants: jest.fn(),
    onOpenShortlists: jest.fn(),
    onOpenInbox: jest.fn(),
    onOpenTalent: jest.fn(),
  };
  const load = jest.fn(async (_id: string, as?: SeatRole): Promise<SampleWorkspaceResult> => ({
    ok: true,
    workspace: workspaceFor(as ?? 'admin'),
  }));
  beforeEach(() => {
    load.mockClear();
    props.onBack.mockClear();
    props.onOpenOpportunity.mockClear();
    props.onOpenApplicants.mockClear();
    props.onOpenShortlists.mockClear();
    props.onOpenInbox.mockClear();
  });

  it('offers the inbox only to a seat that may contact people', async () => {
    await render(<WorkspaceOrganizationScreen {...props} load={load} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Inbox' }));
    expect(props.onOpenInbox).toHaveBeenLastCalledWith(undefined);
    await fireEvent.press(screen.getByText('Reviewer'));
    expect(
      await screen.findByText(/A Reviewer seat does not include the organization inbox/),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Inbox' })).toBeNull();
  });

  it('opens the shortlists as the seat being shown', async () => {
    await render(<WorkspaceOrganizationScreen {...props} load={load} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Shortlists' }));
    expect(props.onOpenShortlists).toHaveBeenLastCalledWith(undefined);
    await fireEvent.press(screen.getByText('Reviewer'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Shortlists' }));
    expect(props.onOpenShortlists).toHaveBeenLastCalledWith('reviewer');
  });

  it('shows the dashboard, verification and listings for the seat held', async () => {
    await render(<WorkspaceOrganizationScreen {...props} load={load} />);
    expect(await screen.findByText('Harbor Lane Casting')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('org-harbor-lane', undefined);
    expect(screen.getByText(/Your seat: Admin/)).toBeOnTheScreen();
    expect(screen.getByText('Verified by the agency.')).toBeOnTheScreen();
    expect(screen.getByText('Ready to send to the agency for approval.')).toBeOnTheScreen();
    // Only a published listing opens; a draft has nowhere public to go.
    await fireEvent.press(screen.getByRole('link', { name: /Series regular/ }));
    expect(props.onOpenOpportunity).toHaveBeenCalledWith('opp-1');
    expect(screen.queryByRole('link', { name: /Market scene extras/ })).toBeNull();
  });

  it('asks the server again for another viewpoint and says it is not access control', async () => {
    await render(<WorkspaceOrganizationScreen {...props} load={load} />);
    await screen.findByText('Harbor Lane Casting');
    expect(screen.getByText(/A demonstration aid, not access control/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Reviewer'));
    expect(
      await screen.findByText(/Verification details are not shown to a Reviewer seat/),
    ).toBeOnTheScreen();
    expect(load).toHaveBeenLastCalledWith('org-harbor-lane', 'reviewer');
    expect(screen.queryByText('Verified by the agency.')).toBeNull();
    await fireEvent.press(screen.getByText('Admin (your seat)'));
    expect(await screen.findByText('Verified by the agency.')).toBeOnTheScreen();
    expect(load).toHaveBeenLastCalledWith('org-harbor-lane', undefined);
  });

  it('opens applicants for a published listing, as the seat being shown', async () => {
    await render(<WorkspaceOrganizationScreen {...props} load={load} />);
    await screen.findByText('Harbor Lane Casting');
    // Only the published listing has applicants to review.
    expect(screen.getAllByRole('button', { name: 'Review applicants' })).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Review applicants' }));
    expect(props.onOpenApplicants).toHaveBeenLastCalledWith('lst-1', undefined);
    await fireEvent.press(screen.getByText('Reviewer'));
    await screen.findByText(/Verification details are not shown to a Reviewer seat/);
    await fireEvent.press(screen.getByRole('button', { name: 'Review applicants' }));
    expect(props.onOpenApplicants).toHaveBeenLastCalledWith('lst-1', 'reviewer');
  });

  it('gives one answer for an unknown organization and one the person has no seat in', async () => {
    await render(
      <WorkspaceOrganizationScreen
        {...props}
        load={async () => ({ ok: false, reason: 'not_found' })}
      />,
    );
    expect(await screen.findByText('Workspace not found')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to your organizations' }));
    expect(props.onBack).toHaveBeenCalled();
  });
});
