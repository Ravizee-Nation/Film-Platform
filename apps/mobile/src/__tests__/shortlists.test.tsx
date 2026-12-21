// Shortlists (slice 10).
import type {
  Shortlist,
  Shortlists,
  SampleShortlistResult,
  SampleShortlistsResult,
} from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ShortlistScreen } from '../screens/ShortlistScreen';
import { ShortlistsScreen } from '../screens/ShortlistsScreen';

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const context = (viewingAs: SeatRole) => ({
  viewer: { name: 'Maya Collins' },
  organization: { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true },
  seat: 'admin' as const,
  viewingAs,
  permissions: [...seatRolePermissions[viewingAs]],
  synthetic: true as const,
});
const fromListing = {
  id: 'sl-opp-1',
  name: 'Lead role',
  kind: 'listing' as const,
  listing: { id: 'opp-1', title: 'Lead role' },
  entries: 2,
  profileIds: ['mem-amara'],
  createdBy: 'Ruth Adeyemi',
  updatedAt: hoursAgo(3),
};
const pool = {
  ...fromListing,
  id: 'sl-pool',
  name: 'New voices to watch',
  kind: 'pool' as const,
  listing: null,
  entries: 1,
};
const page = (shortlists = [fromListing, pool]): Shortlists => ({
  ...context('admin'),
  shortlists,
});
const detail: Shortlist = {
  ...context('admin'),
  shortlist: fromListing,
  entries: [
    {
      id: 'e1',
      name: 'Amara Okafor',
      headline: 'Actor and voice artist',
      location: 'Manchester',
      profileId: 'mem-amara',
      application: { listingId: 'opp-1', applicantId: 'apl-3' },
      addedBy: 'Ruth Adeyemi',
      addedAt: hoursAgo(5),
      notes: 2,
    },
    {
      id: 'e2',
      name: 'Noor Haddad',
      headline: 'Working actor',
      location: 'Leeds',
      profileId: null,
      application: null,
      addedBy: 'Ben Foster',
      addedAt: hoursAgo(30),
      notes: 0,
    },
  ],
};

describe('ShortlistsScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenShortlist: jest.fn() };
  beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));

  it('lists the shortlists, opens one, and offers nothing that changes them', async () => {
    const load = jest.fn(async (): Promise<SampleShortlistsResult> => ({ ok: true, page: page() }));
    await render(
      <ShortlistsScreen organizationId="org-harbor-lane" as="reviewer" load={load} {...handlers} />,
    );
    expect(await screen.findByText('Harbor Lane Casting')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('org-harbor-lane', 'reviewer');
    expect(
      screen.getByText(/private to this organization.*nothing can be changed here/),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: /Lead role.*2 people.*From a listing/ }),
    ).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('link', { name: /New voices to watch.*1 person.*Saved from talent search/ }),
    );
    expect(handlers.onOpenShortlist).toHaveBeenCalledWith('sl-pool');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('explains no shortlists, a missing workspace and a failed load', async () => {
    const first = await render(
      <ShortlistsScreen
        organizationId="o"
        load={async () => ({ ok: true, page: page([]) })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('No shortlists yet')).toBeOnTheScreen();
    await first.unmount();

    const second = await render(
      <ShortlistsScreen
        organizationId="o"
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
    expect(handlers.onBack).toHaveBeenCalled();
    await second.unmount();

    let calls = 0;
    await render(
      <ShortlistsScreen
        organizationId="o"
        load={async () =>
          ++calls === 1 ? { ok: false, reason: 'unavailable' } : { ok: true, page: page() }
        }
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('New voices to watch')).toBeOnTheScreen();
  });
});

describe('ShortlistScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenProfile: jest.fn(), onOpenApplication: jest.fn() };
  beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));
  const props = { organizationId: 'org-harbor-lane', shortlistId: 'sl-opp-1' };

  it('shows who is on the list and opens a profile or application only where one exists', async () => {
    const load = jest.fn(async (): Promise<SampleShortlistResult> => ({ ok: true, detail }));
    await render(<ShortlistScreen {...props} load={load} {...handlers} />);
    expect(await screen.findByText(/Amara Okafor/)).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('org-harbor-lane', 'sl-opp-1', undefined);
    expect(screen.getByText(/2 team notes/)).toBeOnTheScreen();
    expect(screen.getByText(/Noor Haddad/)).toBeOnTheScreen();
    // Only Amara has an application and a public profile; Noor has neither.
    expect(screen.getAllByRole('button')).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Open application' }));
    expect(handlers.onOpenApplication).toHaveBeenCalledWith('opp-1', 'apl-3');
    await fireEvent.press(screen.getByRole('button', { name: 'Public profile' }));
    expect(handlers.onOpenProfile).toHaveBeenCalledWith('mem-amara');
  });

  it('explains an empty list, a missing one and a failed load', async () => {
    const first = await render(
      <ShortlistScreen
        {...props}
        load={async () => ({ ok: true, detail: { ...detail, entries: [] } })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('Nobody on this shortlist')).toBeOnTheScreen();
    await first.unmount();

    const second = await render(
      <ShortlistScreen
        {...props}
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('Shortlist not found')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(handlers.onBack).toHaveBeenCalled();
    await second.unmount();

    await render(
      <ShortlistScreen
        {...props}
        load={async () => ({ ok: false, reason: 'unavailable' })}
        {...handlers}
      />,
    );
    expect(await screen.findByText("We couldn't load this shortlist")).toBeOnTheScreen();
  });
});
