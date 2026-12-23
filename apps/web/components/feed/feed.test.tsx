import type { FeedItem, FeedItemDetail } from '@film/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FeedCard } from '../FeedCard';
import { Comments } from './Comments';
import { PostComposer } from './PostComposer';

const NOW = new Date('2026-12-10T12:00:00.000Z');
const author = {
  id: 'mem-lena',
  name: 'Lena Fischer',
  headline: 'Editor · Berlin',
  type: 'member',
  verified: false,
} as const;
const item: FeedItem = {
  id: 'demo-feed-007',
  kind: 'post',
  author,
  publishedAt: '2026-12-10T09:00:00.000Z',
  body: 'Locked picture on the short today.',
  facts: [],
  stats: { applause: 39, comments: 11 },
  pinned: false,
  synthetic: true,
};
const detail: FeedItemDetail = {
  item,
  demo: true,
  comments: [
    {
      id: 'c1',
      author: { ...author, id: 'mem-kofi', name: 'Kofi Mensah' },
      body: 'Congratulations to everyone involved.',
      postedAt: '2026-12-10T10:00:00.000Z',
      synthetic: true,
    },
    {
      id: 'c2',
      author: { ...author, id: 'mem-priya', name: 'Priya Nair' },
      body: 'Following along.',
      postedAt: '2026-12-10T11:00:00.000Z',
      synthetic: true,
    },
  ],
};

function memoryStorage(initial: unknown = null) {
  let value = initial;
  return {
    read: () => value,
    write: vi.fn((draft: unknown) => {
      value = draft;
    }),
    clear: vi.fn(() => {
      value = null;
    }),
  };
}

describe('FeedCard', () => {
  it('in the feed, links the comment count to the post page with a clear name', () => {
    render(<FeedCard item={item} now={NOW} />);
    expect(
      screen.getByRole('link', { name: '11 comments on this post from Lena Fischer' }),
    ).toHaveAttribute('href', '/posts/demo-feed-007');
  });

  it('in the feed, a title links to its page; on its own page it does not', () => {
    const titled = { ...item, kind: 'news' as const, title: 'A new fund opens' };
    const { unmount } = render(<FeedCard item={titled} now={NOW} />);
    expect(screen.getByRole('link', { name: 'A new fund opens' })).toHaveAttribute(
      'href',
      '/posts/demo-feed-007',
    );
    unmount();
    render(<FeedCard item={titled} now={NOW} full />);
    expect(screen.getByRole('heading', { name: 'A new fund opens' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /A new fund opens|comments/ })).toBeNull();
  });
});

describe('Comments', () => {
  it('lists comments oldest first, says how many are shown, and links each author', () => {
    render(<Comments detail={detail} now={NOW} />);
    const list = within(screen.getByRole('region', { name: 'Comments' }));
    expect(list.getByText('Latest 2 of 11 comments')).toBeInTheDocument();
    const comments = list.getAllByRole('listitem');
    expect(comments[0]).toHaveTextContent('Kofi Mensah · 2h');
    expect(comments[1]).toHaveTextContent('Priya Nair');
    expect(list.getByRole('link', { name: 'Kofi Mensah' })).toHaveAttribute(
      'href',
      '/people/mem-kofi',
    );
  });

  it('offers no way to comment, and says why', () => {
    render(<Comments detail={detail} now={NOW} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('note')).toHaveTextContent('open with member accounts');
  });

  it('says so when there are no comments', () => {
    render(
      <Comments
        detail={{ ...detail, comments: [], item: { ...item, stats: { applause: 0, comments: 0 } } }}
        now={NOW}
      />,
    );
    expect(screen.getByText('No comments yet')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });
});

describe('PostComposer', () => {
  it('checks the post and says plainly that nothing was posted', () => {
    const storage = memoryStorage();
    render(<PostComposer storage={storage} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check my post' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write at least 10 characters.');
    expect(screen.getByLabelText('Your post')).toHaveAttribute('aria-invalid', 'true');

    fireEvent.click(screen.getByRole('radio', { name: /A collaboration request/ }));
    fireEvent.change(screen.getByLabelText('Your post'), {
      target: { value: 'Looking for a colourist for a ten-minute short.' },
    });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check my post' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'This collaboration request is ready. Nothing has been posted',
    );
    expect(storage.write).toHaveBeenLastCalledWith({
      kind: 'collaboration',
      body: 'Looking for a colourist for a ten-minute short.',
      mediaAlt: '',
    });
    expect(screen.queryByRole('button', { name: /^post$|publish|send/i })).toBeNull();
  });

  it('refuses contact details in a public post', () => {
    render(<PostComposer storage={memoryStorage()} />);
    fireEvent.change(screen.getByLabelText('Your post'), {
      target: { value: 'Email me at lena@example.test about the edit.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check my post' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Take out the email address');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('restores a saved draft and clears it on request', () => {
    const storage = memoryStorage({
      kind: 'project_update',
      body: 'We wrapped today.',
      mediaAlt: 'A clapperboard.',
    });
    render(<PostComposer storage={storage} />);
    expect(screen.getByLabelText('Your post')).toHaveValue('We wrapped today.');
    expect(screen.getByRole('radio', { name: /A project update/ })).toBeChecked();
    expect(screen.getByLabelText(/Describe a picture or clip/)).toHaveValue('A clapperboard.');
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
    expect(screen.getByLabelText('Your post')).toHaveValue('');
    expect(storage.clear).toHaveBeenCalled();
  });
});
