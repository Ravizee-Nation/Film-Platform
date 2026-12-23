// Slice 19: who can open a member's work, and who has asked to.
import type { SampleSharingResult, StudioSharing } from '@film/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StudioSharingScreen } from '../screens/StudioSharingScreen';

const org = (name: string) => ({ name, kind: 'organization' as const, verified: true, id: null });
const sharing: StudioSharing = {
  viewer: { name: 'Lena Park', profileId: 'mem-lena' },
  demo: true,
  shares: [
    {
      id: 's1',
      recipient: org('Northlight Pictures'),
      items: ['Pitch deck', 'One-page synopsis'],
      reason: 'application',
      context: 'Pitch decks wanted',
      applicationId: 'app-1',
      grantedAt: '2026-12-15T09:00:00.000Z',
      status: 'active',
      endedAt: null,
      endedReason: null,
    },
    {
      id: 's2',
      recipient: { ...org('Asante Films'), verified: false },
      items: ['Showreel'],
      reason: 'application',
      context: 'Two Chairs',
      applicationId: null,
      grantedAt: '2026-12-01T09:00:00.000Z',
      status: 'ended',
      endedAt: '2026-12-10T09:00:00.000Z',
      endedReason: 'The application was closed.',
    },
  ],
  requests: [
    {
      id: 'r1',
      requester: org('Harbor Lane Casting'),
      work: { title: 'Salt Road', kind: 'screenplay' },
      message: 'We would like to read the full draft.',
      requestedAt: '2026-12-22T09:00:00.000Z',
      status: 'pending',
      decidedAt: null,
    },
    {
      id: 'r2',
      requester: { name: 'Kofi Asante', kind: 'person', verified: false, id: 'mem-kofi' },
      work: { title: 'Small Hours', kind: 'script' },
      message: '',
      requestedAt: '2026-12-02T09:00:00.000Z',
      status: 'declined',
      decidedAt: '2026-12-03T09:00:00.000Z',
    },
  ],
};
const ok: SampleSharingResult = { ok: true, sharing };

describe('StudioSharingScreen', () => {
  it('says who can open the work now and exactly what, and opens the application', async () => {
    const onOpenApplication = jest.fn();
    await render(
      <StudioSharingScreen load={async () => ok} onOpenApplication={onOpenApplication} />,
    );
    expect(await screen.findByText(/This is not your studio/)).toBeOnTheScreen();
    expect(
      screen.getByText('1 person or organization can open your work right now.'),
    ).toBeOnTheScreen();
    const active = within(screen.getByTestId('share-s1'));
    expect(active.getByText('Northlight Pictures · Verified partner')).toBeOnTheScreen();
    expect(active.getByText('Can open: Pitch deck, One-page synopsis')).toBeOnTheScreen();
    await fireEvent.press(active.getByRole('button', { name: 'See the application' }));
    expect(onOpenApplication).toHaveBeenCalledWith('app-1');
  });

  it('shows ended access with when and why, and requests with no way to answer yet', async () => {
    await render(<StudioSharingScreen load={async () => ok} onOpenApplication={jest.fn()} />);
    const ended = within(await screen.findByTestId('share-s2'));
    expect(ended.getByText('Asante Films · Not yet verified')).toBeOnTheScreen();
    expect(
      ended.getByText('Access ended 10 Dec 2026. The application was closed.'),
    ).toBeOnTheScreen();
    const waiting = within(screen.getByTestId('request-r1'));
    expect(waiting.getByText('Asked to open Salt Road (Screenplay)')).toBeOnTheScreen();
    expect(waiting.getByText('“We would like to read the full draft.”')).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('request-r2')).getByText('Declined · 3 Dec 2026'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /approve|decline|end access/i })).toBeNull();
    expect(screen.getByText(/Ending access is not available yet/)).toBeOnTheScreen();
  });

  it('with nothing shared says so; a failed load can be retried', async () => {
    const load = jest
      .fn<Promise<SampleSharingResult>, []>()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: true, sharing: { ...sharing, shares: [], requests: [] } });
    await render(<StudioSharingScreen load={load} onOpenApplication={jest.fn()} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Nobody else can open your work right now.')).toBeOnTheScreen();
    expect(screen.getByText('Nobody is waiting on an answer.')).toBeOnTheScreen();
  });
});
