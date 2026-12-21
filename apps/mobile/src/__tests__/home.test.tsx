// Home feed (slice 1): every state, filters, load more, refresh and navigation.
import type { FeedItem, FeedPage, FeedPageResult } from '@film/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { NotificationsButton } from '../components/NotificationsButton';
import type { FeedLoader } from '../feed';
import { HomeScreen } from '../screens/HomeScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const item = (id: string, over: Partial<FeedItem> = {}): FeedItem => ({
  id,
  kind: 'post',
  author: {
    id: 'm1',
    name: 'Amara Okafor',
    headline: 'Actor · London',
    type: 'member',
    verified: false,
  },
  publishedAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
  body: `Body of ${id}`,
  facts: [],
  stats: { applause: 4, comments: 1 },
  pinned: false,
  synthetic: true,
  ...over,
});
const page = (items: FeedItem[], nextCursor?: string): FeedPage => ({
  items,
  demo: true,
  nextCursor,
});
const ok = (p: FeedPage): FeedPageResult => ({ ok: true, page: p });

beforeEach(() => mockPush.mockClear());

describe('HomeScreen', () => {
  it('shows loading, then the feed with the demo notice', async () => {
    let resolve!: (r: FeedPageResult) => void;
    const load = jest.fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>(
      () => new Promise((r) => (resolve = r)),
    );
    await render(<HomeScreen load={load} />);
    expect(screen.getByLabelText('Loading the feed')).toBeOnTheScreen();
    resolve(
      ok(
        page([
          item('a', {
            kind: 'casting',
            title: 'Lead role',
            pinned: true,
            author: {
              id: 'o',
              name: 'Harbor Lane Casting',
              headline: 'Casting',
              type: 'organization',
              verified: true,
            },
            facts: ['London', 'Paid'],
            media: { kind: 'video', alt: 'A two-minute reel', length: 124 },
            link: { type: 'opportunity', id: 'o1', label: 'View casting call' },
          }),
          item('b'),
        ]),
      ),
    );
    expect(await screen.findByRole('header', { name: 'Lead role' })).toBeOnTheScreen();
    expect(screen.getByText('Pinned · Casting call')).toBeOnTheScreen();
    expect(screen.getByText(/Verified/)).toBeOnTheScreen();
    expect(screen.getByLabelText('A two-minute reel')).toBeOnTheScreen();
    expect(screen.getByText('Video · 2:04')).toBeOnTheScreen();
    expect(screen.getByText('Body of b')).toBeOnTheScreen();
    expect(screen.getByText(/fictional/)).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith({ filter: 'all' });
  });

  it('shows an error with retry when loading fails, and recovers', async () => {
    const load = jest
      .fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([item('a')])));
    await render(<HomeScreen load={load} />);
    expect(await screen.findByRole('alert', { name: /couldn't load the feed/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Body of a')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('filters: the chip is selected, an empty result explains itself and offers a way back', async () => {
    const load = jest
      .fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>()
      .mockResolvedValueOnce(ok(page([item('a')])))
      .mockResolvedValueOnce(ok(page([])))
      .mockResolvedValueOnce(ok(page([item('a')])));
    await render(<HomeScreen load={load} />);
    await screen.findByText('Body of a');
    await fireEvent.press(screen.getByRole('button', { name: 'Events' }));
    expect(await screen.findByRole('header', { name: 'No events right now' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Events' })).toBeSelected();
    expect(load).toHaveBeenLastCalledWith({ filter: 'events' });
    await fireEvent.press(screen.getByRole('button', { name: 'Show everything' }));
    expect(await screen.findByText('Body of a')).toBeOnTheScreen();
  });

  it('an empty feed says nothing is published yet, without the demo notice', async () => {
    const load = jest.fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>().mockResolvedValue({
      ok: true,
      page: { items: [], demo: false },
    });
    await render(<HomeScreen load={load} />);
    expect(await screen.findByRole('header', { name: 'Nothing here yet' })).toBeOnTheScreen();
    expect(screen.queryByText(/fictional/)).toBeNull();
  });

  it('loads more at the end of the list; a failure keeps the items and can be retried', async () => {
    const load = jest
      .fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>()
      .mockResolvedValueOnce(ok(page([item('a')], 'cursor-1')))
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([item('b')])));
    await render(<HomeScreen load={load} />);
    await screen.findByText('Body of a');
    await fireEvent(screen.getByTestId('home-feed'), 'onEndReached');
    expect(await screen.findByText("We couldn't load more")).toBeOnTheScreen();
    expect(screen.getByText('Body of a')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try loading more again' }));
    expect(await screen.findByText('Body of b')).toBeOnTheScreen();
    expect(load).toHaveBeenLastCalledWith({ filter: 'all', cursor: 'cursor-1' });
    await waitFor(() => expect(screen.getByText("You're all caught up.")).toBeOnTheScreen());
  });

  it('pull to refresh keeps items on screen when the refresh fails', async () => {
    const load = jest
      .fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>()
      .mockResolvedValueOnce(ok(page([item('a')])))
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([item('fresh')])));
    await render(<HomeScreen load={load} />);
    await screen.findByText('Body of a');
    const list = screen.getByTestId('home-feed');
    await fireEvent(list, 'refresh');
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Body of a')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    await fireEvent(list, 'refresh');
    expect(await screen.findByText('Body of fresh')).toBeOnTheScreen();
  });

  it('a feed link opens the listing it is about', async () => {
    const load = jest
      .fn<ReturnType<FeedLoader>, Parameters<FeedLoader>>()
      .mockResolvedValue(
        ok(
          page([
            item('a', { link: { type: 'opportunity', id: 'o1', label: 'View casting call' } }),
          ]),
        ),
      );
    await render(<HomeScreen load={load} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'View casting call' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/opportunity/[id]', params: { id: 'o1' } });
  });
});

describe('notifications', () => {
  it('the header bell is a labelled button that opens Notifications', async () => {
    await render(<NotificationsButton />);
    await fireEvent.press(screen.getByRole('button', { name: 'Notifications' }));
    expect(mockPush).toHaveBeenCalledWith('/notifications');
  });

  it('the Notifications screen shows its empty state when there is nothing to show', async () => {
    await render(<NotificationsScreen load={async () => ({ ok: false, reason: 'not_found' })} />);
    expect(await screen.findByRole('header', { name: 'No notifications yet' })).toBeOnTheScreen();
  });
});
