// Slice 26: saved searches (this browser only) and connections (sample only).
import type { ConnectionsOverview } from '@film/contracts';
import type { SavedSearch } from '@film/domain';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SavedSearchStorage } from '../lib/saved-searches-storage';
import { Connections } from './Connections';
import { SaveSearch, SavedSearches } from './SavedSearches';

function memory(initial: unknown = null): SavedSearchStorage & { value: unknown } {
  const store = {
    value: initial,
    read: () => store.value,
    write: (searches: SavedSearch[]) => {
      store.value = searches;
    },
  };
  return store;
}
const NOW = () => new Date('2026-12-23T10:00:00.000Z');
const entry = (id: string, q: string): SavedSearch => ({
  id,
  type: 'people',
  q,
  savedAt: '2026-12-20T10:00:00.000Z',
});

describe('SaveSearch', () => {
  it('saves the current search once, says where it is kept, and counts it', async () => {
    const storage = memory();
    render(
      <SaveSearch
        filters={{ type: 'people', q: 'editor', location: 'Leeds' }}
        storage={storage}
        now={NOW}
      />,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Save this search' }));
    expect(screen.getByTestId('save-search-message')).toHaveTextContent(
      'Saved “People: in Leeds, matching "editor"” in this browser.',
    );
    expect(screen.getByRole('button', { name: 'Search saved' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Saved searches (1)' })).toHaveAttribute(
      'href',
      '/discover/saved',
    );
    expect(storage.value).toMatchObject([{ type: 'people', q: 'editor', location: 'Leeds' }]);
  });

  it('offers nothing to save for the default search, but still links to the list', async () => {
    render(
      <SaveSearch
        filters={{ type: 'people' }}
        storage={memory([entry('a', 'gaffer')])}
        now={NOW}
      />,
    );
    expect(await screen.findByRole('link', { name: 'Saved searches (1)' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('refuses a twenty-first search and says why', async () => {
    const full = Array.from({ length: 20 }, (_, index) => entry(`s${index}`, `term ${index}`));
    render(<SaveSearch filters={{ type: 'projects' }} storage={memory(full)} now={NOW} />);
    expect(await screen.findByRole('button', { name: 'Save this search' })).toBeDisabled();
    expect(screen.getByTestId('save-search-message')).toHaveTextContent(
      'You can keep 20 searches. Remove one to save another.',
    );
  });
});

describe('SavedSearches', () => {
  it('lists searches as links that run them again, and removes one', async () => {
    const storage = memory([
      entry('a', 'gaffer'),
      { ...entry('b', 'x'), type: 'organizations', q: undefined, location: 'Glasgow' },
    ]);
    render(<SavedSearches storage={storage} />);
    const list = within(await screen.findByRole('list', { name: 'Saved searches' }));
    expect(list.getByRole('link', { name: 'People: matching "gaffer"' })).toHaveAttribute(
      'href',
      '/discover?q=gaffer',
    );
    expect(list.getByRole('link', { name: 'Organizations: in Glasgow' })).toHaveAttribute(
      'href',
      '/discover?type=organizations&location=Glasgow',
    );
    fireEvent.click(
      list.getByRole('button', { name: 'Remove saved search: People: matching "gaffer"' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent('Removed “People: matching "gaffer"”.');
    expect(storage.value).toHaveLength(1);
  });

  it('says they stay in this browser, and explains an empty or broken list', async () => {
    render(<SavedSearches storage={memory('not a list')} />);
    expect(await screen.findByRole('note')).toHaveTextContent('kept in this browser only');
    expect(screen.getByText('No saved searches')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to Discover' })).toHaveAttribute(
      'href',
      '/discover',
    );
  });
});

const person = (id: string, name: string) => ({
  id,
  name,
  headline: 'Editor',
  primaryDiscipline: 'editor' as const,
  location: 'Manchester',
});
const overview: ConnectionsOverview = {
  viewer: { name: 'Lena Park', profileId: 'mem-lena' },
  connections: [
    { ...person('mem-nadia', 'Nadia Rahman'), connectedAt: '2026-09-24T10:00:00.000Z' },
  ],
  incoming: [
    {
      ...person('mem-jordan', 'Jordan Mensah'),
      requestedAt: '2026-12-20T10:00:00.000Z',
      mutualConnections: 1,
    },
    {
      ...person('mem-tomas', 'Tomás Barros'),
      requestedAt: '2026-12-01T10:00:00.000Z',
      note: 'We met at the shorts night.',
      mutualConnections: 2,
    },
  ],
  outgoing: [],
  following: [
    {
      kind: 'organization',
      id: 'org-northlight',
      name: 'Northlight Pictures',
      detail: 'Manchester',
    },
  ],
  followerCount: 38,
  demo: true,
};

describe('Connections', () => {
  it('shows requests oldest first, connections, follows and followers as a number', () => {
    const { container } = render(<Connections overview={overview} />);
    expect(screen.getByRole('note')).toHaveTextContent('not yours');
    expect(
      screen.getByText('1 connection · 38 followers · following 1 · 2 requests waiting'),
    ).toBeVisible();
    const requests = within(screen.getByRole('list', { name: 'Requests to connect' })).getAllByRole(
      'listitem',
    );
    expect(requests[0]).toHaveTextContent('Tomás Barros');
    expect(requests[0]).toHaveTextContent('2 connections in common');
    expect(requests[1]).toHaveTextContent('1 connection in common');
    expect(screen.getByRole('link', { name: 'Nadia Rahman' })).toHaveAttribute(
      'href',
      '/people/mem-nadia',
    );
    expect(screen.getByRole('link', { name: 'Northlight Pictures' })).toHaveAttribute(
      'href',
      '/organizations/org-northlight',
    );
    expect(
      screen.getByText(/38 people follow this member\. Followers are shown as a number/),
    ).toBeVisible();
    expect(screen.getByText('You have no unanswered requests.')).toBeVisible();
    // Read-only: nothing to accept, decline, remove or follow.
    expect(container.querySelector('button, input, form')).toBeNull();
  });
});
