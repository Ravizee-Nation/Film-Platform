// Slice 16: a post with its comments, and the post composer.
import type { FeedItem, FeedItemDetail, FeedItemResult } from '@film/contracts';
import { emptyPostDraft, type PostDraft } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FeedCard } from '../components';
import { PostComposerScreen } from '../screens/PostComposerScreen';
import { PostScreen } from '../screens/PostScreen';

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
  publishedAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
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
      postedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      synthetic: true,
    },
  ],
};
const found: FeedItemResult = { ok: true, detail };

function memoryStore(initial: PostDraft = emptyPostDraft()) {
  let value = initial;
  return { read: () => value, write: jest.fn((draft: PostDraft) => void (value = draft)) };
}

describe('FeedCard', () => {
  it('opens the post from the comment count when asked to', async () => {
    const onOpen = jest.fn();
    await render(<FeedCard item={item} now={new Date()} onOpenLink={jest.fn()} onOpen={onOpen} />);
    await fireEvent.press(
      screen.getByRole('link', {
        name: '39 applause, 11 comments. Open this post from Lena Fischer',
      }),
    );
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('PostScreen', () => {
  it('shows the post, its latest comments and why nobody can comment', async () => {
    await render(
      <PostScreen
        id={item.id}
        load={async () => found}
        onBack={jest.fn()}
        onOpenLink={jest.fn()}
      />,
    );
    expect(await screen.findByText('Locked picture on the short today.')).toBeOnTheScreen();
    expect(screen.getByText(/Demonstration post/)).toBeOnTheScreen();
    expect(screen.getByText('Latest 1 of 11 comments')).toBeOnTheScreen();
    expect(screen.getByTestId('comment-c1')).toHaveTextContent(/Kofi Mensah · 2h/);
    expect(screen.getByText(/open with member accounts/)).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a missing post offers the way back', async () => {
    const onBack = jest.fn();
    await render(
      <PostScreen
        id="nope"
        load={async () => ({ ok: false, reason: 'not_found' })}
        onBack={onBack}
        onOpenLink={jest.fn()}
      />,
    );
    expect(await screen.findByText("This post isn't available")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Home' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('a failed load can be retried', async () => {
    const load = jest
      .fn<Promise<FeedItemResult>, [string]>()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce(found);
    await render(<PostScreen id={item.id} load={load} onBack={jest.fn()} onOpenLink={jest.fn()} />);
    expect(await screen.findByText("We couldn't load this post")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Locked picture on the short today.')).toBeOnTheScreen();
  });
});

describe('PostComposerScreen', () => {
  it('checks the post and says plainly that nothing was posted', async () => {
    const store = memoryStore();
    await render(<PostComposerScreen store={store} />);
    expect(screen.getByText(/nothing is posted/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Check my post' }));
    expect(screen.getByText('Write at least 10 characters.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: /A collaboration request/ }));
    await fireEvent.changeText(
      screen.getByLabelText('Your post'),
      'Looking for a colourist for a ten-minute short.',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Check my post' }));
    expect(screen.getByText('This collaboration request is ready')).toBeOnTheScreen();
    expect(screen.getByText(/Nothing has been posted/)).toBeOnTheScreen();
    expect(store.write).toHaveBeenLastCalledWith({
      kind: 'collaboration',
      body: 'Looking for a colourist for a ten-minute short.',
      mediaAlt: '',
    });
  });

  it('refuses contact details in a public post', async () => {
    await render(<PostComposerScreen store={memoryStore()} />);
    await fireEvent.changeText(
      screen.getByLabelText('Your post'),
      'Call +44 7700 900123 about the edit',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Check my post' }));
    expect(screen.getByText(/Take out the email address or phone number/)).toBeOnTheScreen();
    expect(screen.queryByText(/is ready/)).toBeNull();
  });

  it('keeps the draft while the app is open, and clears it on request', async () => {
    const store = memoryStore({ kind: 'project_update', body: 'We wrapped today.', mediaAlt: '' });
    await render(<PostComposerScreen store={store} />);
    expect(screen.getByLabelText('Your post')).toHaveDisplayValue('We wrapped today.');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear draft' }));
    expect(screen.getByLabelText('Your post')).toHaveDisplayValue('');
    expect(store.write).toHaveBeenLastCalledWith(emptyPostDraft());
  });
});
