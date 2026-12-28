// Phone parity (slice 27): saved searches, saved opportunities and talent search.
import type {
  DiscoverItem,
  DiscoverPage,
  OpportunityDetail,
  SampleShortlistsResult,
  SampleWorkspaceResult,
} from '@film/contracts';
import { SAVED_SEARCHES_MAX, seatRolePermissions, type SeatRole } from '@film/domain';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createSavedStore, type SavedListingStore, type SavedSearchStore } from '../saved';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { OpportunityScreen } from '../screens/OpportunityScreen';
import { SavedOpportunitiesScreen } from '../screens/SavedOpportunitiesScreen';
import { SavedSearchesScreen } from '../screens/SavedSearchesScreen';
import { TalentSearchScreen } from '../screens/TalentSearchScreen';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const person = (id: string, name: string): DiscoverItem => ({
  type: 'person',
  id,
  name,
  headline: 'Actor and voice artist',
  primaryDiscipline: 'actor',
  disciplines: ['actor'],
  location: 'London',
  availability: 'available',
  experience: 'emerging',
  verified: false,
  skills: ['Screen acting'],
  creditsCount: 3,
  portfolioCount: 4,
  synthetic: true,
});
const page = (items: DiscoverItem[]): DiscoverPage => ({
  items,
  total: items.length,
  locations: ['London'],
  demo: true,
});
const discover = jest.fn(async () => ({
  ok: true as const,
  page: page([person('m1', 'Amara Okafor')]),
}));

const listing: OpportunityDetail = {
  id: 'opp-mara',
  kind: 'casting_call',
  title: 'Lead role: Mara',
  organization: { id: 'org-h', name: 'Harbor Lane Casting', verified: true },
  summary: 'An actor for a coastal drama.',
  location: 'London',
  workMode: 'on_site',
  compensation: 'paid',
  compensationNote: 'Union scale',
  disciplines: ['actor'],
  deadline: '2099-01-18',
  status: 'open',
  postedAt: '2026-12-18',
  synthetic: true,
  description: 'Mara returns to the fishing town.',
  sections: [],
  eligibility: [],
  dates: 'Spring',
  applyMode: 'application',
  materials: [],
  questions: [],
  reviewedBy: 'Applications are read by Harbor Lane Casting.',
  rightsNotice: 'Your tapes stay yours.',
};

beforeEach(() => discover.mockClear());

describe('saved searches on the phone', () => {
  const searches = (): SavedSearchStore => createSavedStore([]);

  it('offers nothing to save for the default search, and saves a filtered one once', async () => {
    const store = searches();
    await render(<DiscoverScreen load={discover} savedStore={store} onOpenSaved={jest.fn()} />);
    expect(await screen.findByRole('button', { name: 'Saved searches (0)' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Save this search' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Available now' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Save this search' }));
    expect(await screen.findByText('This search is saved.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Saved searches (1)' })).toBeOnTheScreen();
    expect(store.get()).toHaveLength(1);
    expect(store.get()[0]).toMatchObject({ type: 'people', available: 'true' });
  });

  it('starts from a saved search and says when the list is full', async () => {
    const full = Array.from({ length: SAVED_SEARCHES_MAX }, (_, index) => ({
      id: `ss-${index}`,
      type: 'people' as const,
      q: `word ${index}`,
      savedAt: '2026-12-20T10:00:00.000Z',
    }));
    const store: SavedSearchStore = createSavedStore(full);
    await render(
      <DiscoverScreen
        load={discover}
        initial={{ type: 'projects' }}
        savedStore={store}
        onOpenSaved={jest.fn()}
      />,
    );
    await waitFor(() => expect(discover).toHaveBeenCalledWith({ type: 'projects' }));
    expect(await screen.findByText(/the most that can be kept/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Save this search' })).toBeNull();
  });

  it('lists saved searches, runs one and removes one', async () => {
    const store: SavedSearchStore = createSavedStore([
      { id: 'a', type: 'projects', savedAt: '2026-12-20T10:00:00.000Z' },
    ]);
    const onRun = jest.fn();
    await render(<SavedSearchesScreen store={store} onRun={onRun} onBack={jest.fn()} />);
    expect(screen.getByText(/cleared when it closes/)).toBeOnTheScreen();
    expect(screen.getByText('Saved 20 Dec 2026')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Run this search' }));
    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ type: 'projects' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('No saved searches')).toBeOnTheScreen();
    expect(store.get()).toEqual([]);
  });
});

describe('saved opportunities on the phone', () => {
  const found = async () => ({ ok: true as const, opportunity: listing });

  it('saves and unsaves a listing from its page', async () => {
    const store: SavedListingStore = createSavedStore([]);
    const onOpenSaved = jest.fn();
    await render(
      <OpportunityScreen
        id="opp-mara"
        load={found}
        savedStore={store}
        onOpenSaved={onOpenSaved}
        onBack={jest.fn()}
        onApply={jest.fn()}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Save for later' }));
    expect(store.get()).toEqual(['opp-mara']);
    expect(screen.getByText('Saved while the app is open.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'See saved opportunities' }));
    expect(onOpenSaved).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove from saved' }));
    expect(store.get()).toEqual([]);
  });

  it('loads saved listings fresh, says when one is gone, and removes one', async () => {
    const store: SavedListingStore = createSavedStore(['opp-mara', 'opp-gone']);
    const load = jest.fn(async (id: string) =>
      id === 'opp-mara' ? await found() : { ok: false as const, reason: 'not_found' as const },
    );
    const onOpen = jest.fn();
    await render(
      <SavedOpportunitiesScreen store={store} load={load} onOpen={onOpen} onBrowse={jest.fn()} />,
    );
    expect(await screen.findByText('1 saved listing is no longer available.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: /Lead role: Mara/ }));
    expect(onOpen).toHaveBeenCalledWith('opp-mara');
    await fireEvent.press(screen.getByRole('button', { name: 'Remove from saved' }));
    expect(store.get()).toEqual(['opp-gone']);
  });

  it('explains an empty list and a failed load, and retries', async () => {
    const onBrowse = jest.fn();
    const first = await render(
      <SavedOpportunitiesScreen
        store={createSavedStore([])}
        load={found}
        onOpen={jest.fn()}
        onBrowse={onBrowse}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Browse opportunities' }));
    expect(onBrowse).toHaveBeenCalled();
    await first.unmount();

    let calls = 0;
    await render(
      <SavedOpportunitiesScreen
        store={createSavedStore(['opp-mara'])}
        load={async () =>
          ++calls === 1 ? { ok: false as const, reason: 'unavailable' as const } : await found()
        }
        onOpen={jest.fn()}
        onBrowse={jest.fn()}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /Lead role: Mara/ })).toBeOnTheScreen();
  });
});

describe('talent search on the phone', () => {
  const organization = {
    id: 'org-harbor-lane',
    name: 'Harbor Lane Casting',
    kind: 'Casting company',
    location: 'Liverpool',
    about: 'Casting for television drama.',
    verified: true,
  };
  const seat = (viewingAs: SeatRole): SampleWorkspaceResult => ({
    ok: true,
    workspace: {
      viewer: { name: 'Maya Collins' },
      organization,
      seat: 'admin',
      viewingAs,
      permissions: [...seatRolePermissions[viewingAs]],
      listings: [],
      verification: null,
      team: null,
      synthetic: true,
    },
  });
  const lists: SampleShortlistsResult = {
    ok: true,
    page: {
      viewer: { name: 'Maya Collins' },
      organization: { id: organization.id, name: organization.name, verified: true },
      seat: 'admin',
      viewingAs: 'recruiter',
      permissions: [...seatRolePermissions.recruiter],
      synthetic: true,
      shortlists: [
        {
          id: 'sl-pool',
          name: 'New voices to watch',
          kind: 'pool',
          listing: null,
          entries: 1,
          profileIds: ['m1'],
          createdBy: 'Ruth Adeyemi',
          updatedAt: new Date().toISOString(),
        },
      ],
    },
  };
  const talent = jest.fn(async () => ({
    ok: true as const,
    page: page([person('m1', 'Amara Okafor'), person('m2', 'Jordan Mensah')]),
  }));
  beforeEach(() => talent.mockClear());

  it('searches public profiles for a recruiter and shows which shortlists people are on', async () => {
    const onOpenPerson = jest.fn();
    await render(
      <TalentSearchScreen
        organizationId="org-harbor-lane"
        as="recruiter"
        loadSeat={async () => seat('recruiter')}
        loadLists={async () => lists}
        search={talent}
        onBack={jest.fn()}
        onOpenPerson={onOpenPerson}
      />,
    );
    expect(await screen.findByText('On: New voices to watch')).toBeOnTheScreen();
    expect(screen.getByText('Not on a shortlist')).toBeOnTheScreen();
    expect(screen.getByText(/nothing can be changed here/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Available now' }));
    await waitFor(() => expect(talent).toHaveBeenLastCalledWith({ available: 'true' }));
    await fireEvent.press(await screen.findByRole('link', { name: /Amara Okafor/ }));
    expect(onOpenPerson).toHaveBeenCalledWith('m1');
  });

  it('searches nothing and loads no shortlists for a seat without talent search', async () => {
    const loadLists = jest.fn(async () => lists);
    await render(
      <TalentSearchScreen
        organizationId="org-harbor-lane"
        as="reviewer"
        loadSeat={async () => seat('reviewer')}
        loadLists={loadLists}
        search={talent}
        onBack={jest.fn()}
        onOpenPerson={jest.fn()}
      />,
    );
    expect(await screen.findByText('Your seat does not include talent search')).toBeOnTheScreen();
    expect(talent).not.toHaveBeenCalled();
    expect(loadLists).not.toHaveBeenCalled();
  });

  it('gives one answer for a missing organization, and reports a failed search', async () => {
    const first = await render(
      <TalentSearchScreen
        organizationId="org-nope"
        loadSeat={async () => ({ ok: false, reason: 'not_found' })}
        loadLists={async () => lists}
        search={talent}
        onBack={jest.fn()}
        onOpenPerson={jest.fn()}
      />,
    );
    expect(await screen.findByText('Workspace not found')).toBeOnTheScreen();
    await first.unmount();

    await render(
      <TalentSearchScreen
        organizationId="org-harbor-lane"
        loadSeat={async () => seat('admin')}
        loadLists={async () => lists}
        search={async () => ({ ok: false, reason: 'unavailable' })}
        onBack={jest.fn()}
        onOpenPerson={jest.fn()}
      />,
    );
    expect(await screen.findByText("We couldn't run that search")).toBeOnTheScreen();
  });
});
