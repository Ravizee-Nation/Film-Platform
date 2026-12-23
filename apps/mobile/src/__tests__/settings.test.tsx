// Slice 21: account and settings on the phone.
import type { AccountOverview } from '@film/contracts';
import { defaultPrivacyPrefs } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccountSettingsScreen } from '../screens/AccountSettingsScreen';
import { HelpScreen } from '../screens/HelpScreen';
import { PrivacySettingsScreen } from '../screens/PrivacySettingsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { createMemoryPrivacyStore } from '../settings';

const account: AccountOverview = {
  viewer: { name: 'Lena Park', profileId: 'mem-lena' },
  emailHint: 'l•••@example.test',
  emailVerified: true,
  memberSince: '2026-05-27T09:00:00.000Z',
  methods: [{ kind: 'password', addedAt: '2026-05-27T09:00:00.000Z' }],
  twoStep: false,
  sessions: [
    {
      id: 'here',
      device: 'iPhone · Film Platform app',
      place: 'Glasgow',
      signedInAt: '2026-12-22T09:00:00.000Z',
      lastActiveAt: '2026-12-23T09:00:00.000Z',
      current: true,
    },
    {
      id: 'old',
      device: 'Firefox on Windows · website',
      place: 'Edinburgh',
      signedInAt: '2026-11-13T09:00:00.000Z',
      lastActiveAt: '2026-11-27T09:00:00.000Z',
      current: false,
    },
  ],
  demo: true,
};

describe('SettingsScreen', () => {
  it('opens each area', async () => {
    const onOpen = jest.fn();
    await render(<SettingsScreen onOpen={onOpen} />);
    for (const [label, destination] of [
      ['Account and security', 'account'],
      ['Privacy', 'privacy'],
      ['Notifications', 'notifications'],
      ['Help, your data and policies', 'help'],
    ] as const) {
      await fireEvent.press(screen.getByRole('link', { name: new RegExp(`^${label}`) }));
      expect(onOpen).toHaveBeenLastCalledWith(destination);
    }
  });
});

describe('AccountSettingsScreen', () => {
  it('shows a hidden address and other devices, with nothing to press', async () => {
    await render(<AccountSettingsScreen load={async () => ({ ok: true, account })} />);
    expect(await screen.findByText('l•••@example.test · Confirmed')).toBeOnTheScreen();
    expect(screen.getByText(/This is not your account/)).toBeOnTheScreen();
    expect(
      screen.getByText('This device: iPhone · Film Platform app · near Glasgow'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('session-old')).toHaveTextContent(
      /Near Edinburgh · Last active 27 Nov 2026/,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('says there is no account when demonstration content is off, and offers a retry on failure', async () => {
    const first = await render(
      <AccountSettingsScreen load={async () => ({ ok: false, reason: 'not_found' })} />,
    );
    expect(await screen.findByText('You do not have an account yet')).toBeOnTheScreen();
    await first.unmount();
    const load = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: true, account });
    await render(<AccountSettingsScreen load={load} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('How you sign in')).toBeOnTheScreen();
  });
});

describe('PrivacySettingsScreen', () => {
  it('starts cautious and records each choice in the app', async () => {
    const store = createMemoryPrivacyStore();
    await render(<PrivacySettingsScreen store={store} />);
    expect(screen.getByTestId('privacy-summary')).toHaveTextContent(
      'Only members can find your profile, and new people reach you as a request.',
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Nobody, Who can find your profile' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Show my city' }));
    expect(store.get()).toEqual({
      ...defaultPrivacyPrefs(),
      discoverable: 'nobody',
      showLocation: false,
    });
    expect(screen.getByTestId('privacy-summary')).toHaveTextContent(
      'Your profile is left out of search, and new people reach you as a request.',
    );
    expect(screen.getByText(/are not enforced yet/)).toBeOnTheScreen();
  });
});

describe('HelpScreen', () => {
  it('lists the planned policies as not yet written and has no form', async () => {
    await render(<HelpScreen />);
    expect(screen.getByTestId('policy-terms')).toHaveTextContent(
      /Terms of service.*Not yet written/,
    );
    expect(
      screen.getByText(/They are not legal terms and nobody has agreed to them/),
    ).toBeOnTheScreen();
    expect(screen.getByText('Delete your account')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
