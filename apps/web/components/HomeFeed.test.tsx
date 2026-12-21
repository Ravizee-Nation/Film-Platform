import type { FeedItem, FeedPage, FeedPageResult } from '@film/contracts';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeFeed, type FeedLoader } from './HomeFeed';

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

describe('HomeFeed', () => {
  it('renders the server-provided page as a labelled feed of articles, with the demo notice', () => {
    render(
      <HomeFeed
        initial={page([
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
            link: { type: 'opportunity', id: 'o1', label: 'View casting call' },
            media: { kind: 'video', alt: 'A two-minute reel', length: 124 },
          }),
          item('b'),
        ])}
      />,
    );
    const feed = screen.getByRole('feed', { name: 'All feed' });
    const articles = within(feed).getAllByRole('article');
    expect(articles).toHaveLength(2);
    expect(within(articles[0]!).getByRole('heading', { name: 'Lead role' })).toBeInTheDocument();
    expect(within(articles[0]!).getByText(/Verified/)).toBeInTheDocument();
    expect(within(articles[0]!).getByText('Pinned · Casting call')).toBeInTheDocument();
    expect(within(articles[0]!).getByRole('img', { name: 'A two-minute reel' })).toHaveTextContent(
      'Video · 2:04',
    );
    expect(within(articles[0]!).getByRole('link', { name: 'View casting call' })).toHaveAttribute(
      'href',
      '/opportunities/o1',
    );
    expect(within(articles[1]!).getByText('3h')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(/fictional/);
    expect(screen.getByText("You're all caught up.")).toBeInTheDocument();
  });

  it('shows the error state with a retry when the first load failed, and recovers', async () => {
    const load = vi.fn<FeedLoader>().mockResolvedValue(ok(page([item('a')])));
    render(<HomeFeed initial={null} load={load} />);
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load the feed");
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article')).toBeInTheDocument();
    expect(load).toHaveBeenCalledWith({ filter: 'all' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('changing the filter shows loading, then results, and marks the chip pressed', async () => {
    let resolve!: (r: FeedPageResult) => void;
    const load = vi.fn<FeedLoader>(() => new Promise((r) => (resolve = r)));
    render(<HomeFeed initial={page([item('a')])} load={load} />);
    fireEvent.click(screen.getByRole('button', { name: 'Casting' }));
    expect(screen.getByRole('status', { name: 'Loading the feed' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Casting' })).toHaveAttribute('aria-pressed', 'true');
    resolve(ok(page([item('c', { kind: 'casting', title: 'Dancers wanted' })])));
    expect(await screen.findByRole('feed', { name: 'Casting feed' })).toBeInTheDocument();
    expect(load).toHaveBeenCalledWith({ filter: 'casting' });
  });

  it('an empty filter explains itself and offers a way back', async () => {
    const load = vi
      .fn<FeedLoader>()
      .mockResolvedValueOnce(ok(page([])))
      .mockResolvedValueOnce(ok(page([item('a')])));
    render(<HomeFeed initial={page([item('a')])} load={load} />);
    fireEvent.click(screen.getByRole('button', { name: 'Events' }));
    expect(await screen.findByRole('heading', { name: 'No events right now' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show everything' }));
    expect(await screen.findByRole('feed', { name: 'All feed' })).toBeInTheDocument();
  });

  it('an empty feed with no filter says nothing is published yet', () => {
    render(<HomeFeed initial={{ items: [], demo: false }} />);
    expect(screen.getByRole('heading', { name: 'Nothing here yet' })).toBeInTheDocument();
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('load more appends the next page; a failure keeps what is shown and can be retried', async () => {
    const load = vi
      .fn<FeedLoader>()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([item('b')])));
    render(<HomeFeed initial={page([item('a')], 'cursor-1')} load={load} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("couldn't load more");
    expect(screen.getAllByRole('article')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Try loading more again' }));
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
    expect(load).toHaveBeenLastCalledWith({ filter: 'all', cursor: 'cursor-1' });
    expect(screen.getByText("You're all caught up.")).toBeInTheDocument();
  });

  it('a slow response for an old filter never replaces the current one', async () => {
    const resolvers: ((r: FeedPageResult) => void)[] = [];
    const load = vi.fn<FeedLoader>(() => new Promise((r) => resolvers.push(r)));
    render(<HomeFeed initial={page([item('a')])} load={load} />);
    fireEvent.click(screen.getByRole('button', { name: 'Jobs' }));
    fireEvent.click(screen.getByRole('button', { name: 'Events' }));
    resolvers[1]!(ok(page([item('event-1', { kind: 'event', title: 'Meet-up' })])));
    expect(await screen.findByRole('heading', { name: 'Meet-up' })).toBeInTheDocument();
    resolvers[0]!(ok(page([item('job-1', { kind: 'job', title: 'Old job' })])));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole('heading', { name: 'Old job' })).toBeNull();
  });
});
