// Discover and public profiles (slice 2).
import type {
  DiscoverItem,
  DiscoverPage,
  DiscoverPageResult,
  PersonProfile,
} from '@film/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { DiscoverLoader, ProfileLoader } from '../directory';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { PersonProfileScreen } from '../screens/PersonProfileScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const person = (
  id: string,
  name: string,
  over: Partial<Extract<DiscoverItem, { type: 'person' }>> = {},
): DiscoverItem => ({
  type: 'person',
  id,
  name,
  headline: 'Actor and voice artist',
  primaryDiscipline: 'actor',
  disciplines: ['actor', 'voice_artist'],
  location: 'London',
  availability: 'available',
  experience: 'emerging',
  verified: false,
  skills: ['Screen acting', 'Stage combat'],
  creditsCount: 3,
  portfolioCount: 4,
  synthetic: true,
  ...over,
});
const project: DiscoverItem = {
  type: 'project',
  id: 'p1',
  title: 'The Crossing',
  format: 'Limited series',
  stage: 'Development',
  logline: 'A ferry route.',
  ownerName: 'Lena Park',
  location: 'Glasgow',
  seeking: ['screenwriter'],
  synthetic: true,
};
const page = (items: DiscoverItem[], over: Partial<DiscoverPage> = {}): DiscoverPage => ({
  items,
  total: items.length,
  locations: ['Glasgow', 'London'],
  demo: true,
  ...over,
});
const ok = (p: DiscoverPage): DiscoverPageResult => ({ ok: true, page: p });
type Load = jest.Mock<ReturnType<DiscoverLoader>, Parameters<DiscoverLoader>>;
const loader = (): Load => jest.fn<ReturnType<DiscoverLoader>, Parameters<DiscoverLoader>>();

beforeEach(() => mockPush.mockClear());

describe('DiscoverScreen', () => {
  it('loads people, shows the count, and a person opens their profile', async () => {
    let resolve!: (result: DiscoverPageResult) => void;
    const load = loader().mockImplementation(() => new Promise((r) => (resolve = r)));
    await render(<DiscoverScreen load={load} />);
    expect(screen.getByLabelText('Searching')).toBeOnTheScreen();
    resolve(ok(page([person('mem-a', 'Amara Okafor')], { total: 16 })));
    const card = await screen.findByRole('link', {
      name: /Amara Okafor\. Actor, Voice artist\. London\. Available\./,
    });
    expect(screen.getByText('All people: 16 results')).toBeOnTheScreen();
    expect(screen.getByText('Actor · primary')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith({ type: 'people' });
    await fireEvent.press(card);
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/people/[id]', params: { id: 'mem-a' } });
  });

  it('searching from the keyboard sends the trimmed text', async () => {
    const load = loader().mockResolvedValue(ok(page([person('mem-t', 'Tomás Barros')])));
    await render(<DiscoverScreen load={load} />);
    await screen.findByRole('link', { name: /Tomás Barros/ });
    const box = screen.getByLabelText('Search by name, skill, role or title');
    await fireEvent.changeText(box, '  anamorphic ');
    await fireEvent(box, 'submitEditing');
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ type: 'people', q: 'anamorphic' }));
    expect(await screen.findByText('People: matching "anamorphic": 1 result')).toBeOnTheScreen();
  });

  it('discipline, availability and location chips combine, and toggle off again', async () => {
    const load = loader().mockResolvedValue(ok(page([person('mem-d', 'Diego Ruiz')])));
    await render(<DiscoverScreen load={load} />);
    await screen.findByRole('link', { name: /Diego Ruiz/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Music' }));
    await screen.findByRole('link', { name: /Diego Ruiz/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Available now' }));
    await screen.findByRole('link', { name: /Diego Ruiz/ });
    await fireEvent.press(screen.getByRole('button', { name: 'London' }));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith({
        type: 'people',
        group: 'music',
        available: 'true',
        location: 'London',
      }),
    );
    await screen.findByRole('link', { name: /Diego Ruiz/ });
    expect(screen.getByRole('button', { name: 'Music' })).toBeSelected();
    await fireEvent.press(screen.getByRole('button', { name: 'Music' }));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith({
        type: 'people',
        group: undefined,
        available: 'true',
        location: 'London',
      }),
    );
  });

  it('projects: people-only filters disappear and project cards show what they seek', async () => {
    const load = loader()
      .mockResolvedValueOnce(ok(page([person('mem-a', 'Amara Okafor')])))
      .mockResolvedValueOnce(ok(page([project])));
    await render(<DiscoverScreen load={load} />);
    await screen.findByRole('link', { name: /Amara Okafor/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Projects' }));
    expect(await screen.findByRole('header', { name: 'The Crossing' })).toBeOnTheScreen();
    expect(screen.getByText('Seeking: Screenwriter')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Available now' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Music' })).toBeNull();
    expect(load).toHaveBeenLastCalledWith({ type: 'projects', q: undefined });
  });

  it('no matches explains and clears; an error keeps filters and retries', async () => {
    const load = loader()
      .mockResolvedValueOnce(ok(page([person('mem-a', 'Amara Okafor')])))
      .mockResolvedValueOnce(ok(page([], { total: 0 })))
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([person('mem-a', 'Amara Okafor')])));
    await render(<DiscoverScreen load={load} />);
    await screen.findByRole('link', { name: /Amara Okafor/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Writing' }));
    expect(await screen.findByRole('header', { name: 'No matches' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear filters' }));
    expect(
      await screen.findByRole('alert', { name: /couldn't run that search/ }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /Amara Okafor/ })).toBeOnTheScreen();
  });

  it('loads more results at the end of the list', async () => {
    const load = loader()
      .mockResolvedValueOnce(
        ok(page([person('mem-a', 'Amara Okafor')], { total: 2, nextCursor: 'c1' })),
      )
      .mockResolvedValueOnce(ok(page([person('mem-b', 'Priya Shah')], { total: 2 })));
    await render(<DiscoverScreen load={load} />);
    await screen.findByRole('link', { name: /Amara Okafor/ });
    await fireEvent(screen.getByTestId('discover-results'), 'onEndReached');
    expect(await screen.findByRole('link', { name: /Priya Shah/ })).toBeOnTheScreen();
    expect(load).toHaveBeenLastCalledWith({ type: 'people' }, 'c1');
  });
});

const profile: PersonProfile = {
  id: 'mem-a',
  name: 'Amara Okafor',
  headline: 'Actor and voice artist',
  primaryDiscipline: 'actor',
  disciplines: ['actor', 'voice_artist'],
  location: 'London',
  availability: 'available',
  experience: 'emerging',
  verified: false,
  skills: ['Screen acting', 'Stage combat'],
  creditsCount: 1,
  portfolioCount: 3,
  synthetic: true,
  about: 'Screen and stage actor.',
  languages: ['English', 'Igbo'],
  credits: [{ title: 'Low Tide', role: 'Lead', year: 2026, format: 'Short film' }],
  portfolio: [{ id: 'pf1', title: 'Showreel 2026', kind: 'video', alt: 'Two-minute showreel' }],
  restrictedPortfolioCount: 2,
};

describe('PersonProfileScreen', () => {
  const profileLoader = () => jest.fn<ReturnType<ProfileLoader>, Parameters<ProfileLoader>>();

  it('shows the profile: disciplines with the primary marked, about, public portfolio, credits', async () => {
    let resolve!: (result: Awaited<ReturnType<ProfileLoader>>) => void;
    const load = profileLoader().mockImplementation(() => new Promise((r) => (resolve = r)));
    await render(<PersonProfileScreen id="mem-a" load={load} onBack={jest.fn()} />);
    expect(screen.getByLabelText('Loading profile')).toBeOnTheScreen();
    resolve({ ok: true, profile });
    expect(await screen.findByRole('header', { name: 'Amara Okafor' })).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('mem-a');
    expect(screen.getByText('Actor · primary')).toBeOnTheScreen();
    expect(screen.getByText('Voice artist')).toBeOnTheScreen();
    expect(screen.getByLabelText('Showreel 2026. Two-minute showreel')).toBeOnTheScreen();
    expect(
      screen.getByText(/2 more items are shared with members only or on request/),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Low Tide, Lead, Short film, 2026')).toBeOnTheScreen();
    expect(screen.getByText(/This person is fictional/)).toBeOnTheScreen();
  });

  it('a missing profile explains and offers the way back', async () => {
    const onBack = jest.fn();
    const load = profileLoader().mockResolvedValue({ ok: false, reason: 'not_found' });
    await render(<PersonProfileScreen id="mem-x" load={load} onBack={onBack} />);
    expect(
      await screen.findByRole('header', { name: "This profile isn't available" }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Discover' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('a load failure can be retried', async () => {
    const load = profileLoader()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: true, profile });
    await render(<PersonProfileScreen id="mem-a" load={load} onBack={jest.fn()} />);
    expect(
      await screen.findByRole('alert', { name: /couldn't load this profile/ }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('header', { name: 'Amara Okafor' })).toBeOnTheScreen();
  });

  it('empty credits and portfolio have their own messages', async () => {
    const load = profileLoader().mockResolvedValue({
      ok: true,
      profile: { ...profile, credits: [], portfolio: [], restrictedPortfolioCount: 0 },
    });
    await render(<PersonProfileScreen id="mem-a" load={load} onBack={jest.fn()} />);
    expect(await screen.findByText('No public portfolio items.')).toBeOnTheScreen();
    expect(screen.getByText('No credits listed yet.')).toBeOnTheScreen();
  });
});
