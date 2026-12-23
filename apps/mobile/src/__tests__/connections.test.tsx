// Slice 26: connections on the phone (sample only).
import type { ConnectionsOverview } from '@film/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ConnectionsScreen } from '../screens/ConnectionsScreen';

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
      ...person('mem-tomas', 'Tomás Barros'),
      requestedAt: '2026-12-01T10:00:00.000Z',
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
  followerCount: 1,
  demo: true,
};

describe('ConnectionsScreen', () => {
  it('shows the summary, opens a profile, and offers nothing to accept or remove', async () => {
    const onOpenPerson = jest.fn();
    await render(
      <ConnectionsScreen load={async () => ({ ok: true, overview })} onOpenPerson={onOpenPerson} />,
    );
    expect(await screen.findByTestId('connections-summary')).toHaveTextContent(
      '1 connection · 1 follower · following 1 · 1 request waiting',
    );
    expect(screen.getByText(/not yours/)).toBeOnTheScreen();
    expect(screen.getByText(/1 person follows this member/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: /^Nadia Rahman/ }));
    expect(onOpenPerson).toHaveBeenCalledWith('mem-nadia');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('explains when there are none, and offers a retry when loading fails', async () => {
    const first = await render(
      <ConnectionsScreen
        load={async () => ({ ok: false, reason: 'not_found' })}
        onOpenPerson={jest.fn()}
      />,
    );
    expect(await screen.findByText('No connections yet')).toBeOnTheScreen();
    await first.unmount();
    const load = jest.fn(async () => ({ ok: false as const, reason: 'unavailable' as const }));
    await render(<ConnectionsScreen load={load} onOpenPerson={jest.fn()} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(load).toHaveBeenCalledTimes(2);
  });
});
