// Slice 17: a member's applications tracker and one application's receipt and timeline.
import type {
  MyApplicationDetail,
  MyApplications,
  SampleApplicationResult,
  SampleApplicationsResult,
} from '@film/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { MyApplicationScreen } from '../screens/MyApplicationScreen';
import { MyApplicationsScreen } from '../screens/MyApplicationsScreen';

const listing = {
  id: 'opp-1',
  title: 'Regional Stories',
  kind: 'competition',
  organizationName: 'Northlight Studios',
  organizationVerified: true,
} as const;
const summary = (id: string, status: MyApplications['items'][number]['status']) => ({
  id,
  reference: `RN-${id}`,
  listing: { ...listing, title: `Listing ${id}` },
  status,
  sentAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-08T09:00:00.000Z',
  synthetic: true,
});
const applications: MyApplications = {
  viewer: { name: 'Lena Park', profileId: 'mem-lena' },
  demo: true,
  items: [summary('a', 'shortlisted'), summary('b', 'sent'), summary('c', 'not_selected')],
};
const detail: MyApplicationDetail = {
  viewer: applications.viewer,
  application: { ...summary('a', 'shortlisted'), listing },
  materials: [{ label: 'Series treatment', kind: 'script', originalWork: true }],
  answers: [{ question: 'Is this your own work?', answer: 'Yes' }],
  note: 'A six-part series.',
  rightsNotice: 'Northlight Studios may read your treatment to assess it for this call only.',
  timeline: [
    { at: '2026-12-01T09:00:00.000Z', title: 'You sent your application', detail: 'Receipt RN-a.' },
    {
      at: '2026-12-08T09:00:00.000Z',
      title: 'You were shortlisted',
      detail: 'You are on the shortlist.',
    },
  ],
  demo: true,
};
const list: SampleApplicationsResult = { ok: true, applications };
const one: SampleApplicationResult = { ok: true, detail };

describe('MyApplicationsScreen', () => {
  it('lists applications with status and receipt, and opens one', async () => {
    const onOpen = jest.fn();
    await render(<MyApplicationsScreen load={async () => list} onOpen={onOpen} />);
    expect(await screen.findByText(/nothing has been sent/)).toBeOnTheScreen();
    expect(screen.getByText('Shortlisted · Competition · Northlight Studios')).toBeOnTheScreen();
    expect(screen.getByText('Receipt RN-a')).toBeOnTheScreen();
    expect(screen.getAllByText('Sent 1 Dec 2026')).toHaveLength(3);
    await fireEvent.press(screen.getByText('Listing a'));
    expect(onOpen).toHaveBeenCalledWith('a');
  });

  it('filters with counts, and explains an empty filter', async () => {
    await render(
      <MyApplicationsScreen
        load={async () => ({
          ok: true,
          applications: { ...applications, items: [summary('b', 'sent')] },
        })}
        onOpen={jest.fn()}
      />,
    );
    await fireEvent.press(await screen.findByText('Finished (0)'));
    expect(screen.getByText('Nothing finished')).toBeOnTheScreen();
    expect(screen.queryByText('Listing b')).toBeNull();
    await fireEvent.press(screen.getByText('In progress (1)'));
    expect(screen.getByText('Listing b')).toBeOnTheScreen();
  });

  it('a failed load can be retried; no demo content reads as no applications', async () => {
    const load = jest
      .fn<Promise<SampleApplicationsResult>, []>()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: false, reason: 'not_found' });
    await render(<MyApplicationsScreen load={load} onOpen={jest.fn()} />);
    expect(await screen.findByText("We couldn't load your applications")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No applications yet')).toBeOnTheScreen();
  });
});

describe('MyApplicationScreen', () => {
  it('shows the receipt, what was sent, the terms and the timeline in order', async () => {
    const onOpenListing = jest.fn();
    await render(
      <MyApplicationScreen
        id="a"
        load={async () => one}
        onBack={jest.fn()}
        onOpenListing={onOpenListing}
      />,
    );
    expect(await screen.findByRole('header', { name: 'Regional Stories' })).toBeOnTheScreen();
    expect(screen.getByText('Receipt number: RN-a')).toBeOnTheScreen();
    expect(screen.getByText('Sent: 1 Dec 2026')).toBeOnTheScreen();
    expect(screen.getByText('• Series treatment · your original work')).toBeOnTheScreen();
    expect(screen.getByText(/for this call only/)).toBeOnTheScreen();
    expect(screen.getByText(/You keep the copyright and ownership/)).toBeOnTheScreen();
    expect(screen.getByTestId('timeline-0')).toHaveTextContent(/You sent your application/);
    expect(screen.getByTestId('timeline-1')).toHaveTextContent(/You were shortlisted8 Dec 2026/);
    await fireEvent.press(screen.getByRole('button', { name: 'View the listing' }));
    expect(onOpenListing).toHaveBeenCalledWith('opp-1');
  });

  it('offers no withdraw control, and says what will be possible', async () => {
    await render(
      <MyApplicationScreen
        id="a"
        load={async () => one}
        onBack={jest.fn()}
        onOpenListing={jest.fn()}
      />,
    );
    expect(await screen.findByText(/It is not available yet\./)).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'View the listing' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /withdraw/i })).toBeNull();
  });

  it('a missing application offers the way back', async () => {
    const onBack = jest.fn();
    await render(
      <MyApplicationScreen
        id="x"
        load={async () => ({ ok: false, reason: 'not_found' })}
        onBack={onBack}
        onOpenListing={jest.fn()}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to My applications' }));
    expect(onBack).toHaveBeenCalled();
  });
});
