// Slice 21: account and settings.
import { defaultPrivacyPrefs, type AccountOverview } from '@film/domain';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clearDeviceData,
  deviceData,
  heldDeviceData,
  type DeviceStore,
} from '../../lib/device-data';
import type { PrivacyStorage } from '../../lib/privacy-storage';
import { AccountView } from './AccountView';
import { DeviceData } from './DeviceData';
import { PrivacyEditor } from './PrivacyEditor';
import { SettingsShell } from './SettingsShell';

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
      device: 'Chrome on Mac · website',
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
    {
      id: 'phone',
      device: 'iPhone · Film Platform app',
      place: '',
      signedInAt: '2026-12-11T09:00:00.000Z',
      lastActiveAt: '2026-12-23T04:00:00.000Z',
      current: false,
    },
  ],
  demo: true,
};

function store(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  const device: DeviceStore = {
    keys: () => [...data.keys()],
    remove: (key) => void data.delete(key),
  };
  return { device, keys: () => [...data.keys()] };
}

describe('SettingsShell', () => {
  it('names the page, shows the notice and marks the current section', () => {
    render(
      <SettingsShell current="privacy" notice="Not enforced yet.">
        <p>body</p>
      </SettingsShell>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Settings: Privacy' })).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent('Not enforced yet.');
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Overview', 'Account and security', 'Privacy', 'Your data', 'Help']);
    expect(within(nav).getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

describe('AccountView', () => {
  it('shows a hidden address, this device, and other devices most recent first', () => {
    render(<AccountView account={account} />);
    expect(screen.getByText('l•••@example.test · Confirmed')).toBeVisible();
    expect(screen.getByText('Email and password')).toBeVisible();
    expect(screen.getByText(/This device:/).parentElement).toHaveTextContent(
      'Chrome on Mac · website · near Glasgow',
    );
    const others = within(screen.getByRole('list', { name: 'Other devices' })).getAllByRole(
      'listitem',
    );
    expect(others.map((item) => item.textContent)).toEqual([
      expect.stringContaining('iPhone · Film Platform app · last active 23 Dec 2026'),
      expect.stringContaining('Firefox on Windows · website · near Edinburgh'),
    ]);
  });

  it('offers no control that would change the account', () => {
    render(<AccountView account={account} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText(/Signing out of another device.*not available yet/)).toBeVisible();
  });
});

describe('PrivacyEditor', () => {
  it('starts cautious, saves each change on the device and summarises it', async () => {
    let saved: unknown = null;
    const storage: PrivacyStorage = { read: () => saved, write: (prefs) => (saved = prefs) };
    render(<PrivacyEditor storage={storage} />);
    expect(
      await screen.findByText(
        'Only members can find your profile, and new people reach you as a request.',
      ),
    ).toBeVisible();
    expect(screen.getByRole('radio', { name: /^Members only/ })).toBeChecked();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Who can find your profile' })).getByRole('radio', {
        name: /^Nobody/,
      }),
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show my city' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved on this device.');
    expect(saved).toEqual({
      ...defaultPrivacyPrefs(),
      discoverable: 'nobody',
      showLocation: false,
    });
    expect(
      screen.getByText(
        'Your profile is left out of search, and new people reach you as a request.',
      ),
    ).toBeVisible();
  });

  it('falls back to the defaults when what is stored is not valid', async () => {
    const storage: PrivacyStorage = { read: () => ({ discoverable: 'everyone' }), write: () => {} };
    render(<PrivacyEditor storage={storage} />);
    expect(await screen.findByRole('radio', { name: /^Members only/ })).toBeChecked();
  });
});

describe('device data', () => {
  it('lists every key a storage module uses, so nothing is left behind by "clear everything"', () => {
    const lib = join(__dirname, '../../lib');
    const sources = [
      ...readdirSync(lib)
        .filter((name) => name.endsWith('-storage.ts'))
        .map((name) => readFileSync(join(lib, name), 'utf8')),
      readFileSync(join(__dirname, '../ApplicationForm.tsx'), 'utf8'),
    ].join('\n');
    const used = [...sources.matchAll(/(?:const KEY = '([a-z-]+)'|=> `([a-z-]+:)\$\{)/g)].map(
      (match) => match[1] ?? match[2],
    );
    expect(used.length).toBeGreaterThanOrEqual(8);
    expect([...new Set(used)].sort()).toEqual(deviceData.map((kind) => kind.prefix).sort());
  });

  it('counts what is held and clears only what this website keeps', () => {
    const { device, keys } = store({
      'studio-draft': '{}',
      'application-draft:opp-1': '{}',
      'application-draft:opp-2': '{}',
      'some-other-site-key': 'x',
      'studio-draft-backup': 'x',
    });
    expect(heldDeviceData(device).map((kind) => [kind.prefix, kind.count])).toEqual([
      ['studio-draft', 1],
      ['application-draft:', 2],
    ]);
    expect(clearDeviceData(device)).toBe(3);
    expect(keys()).toEqual(['some-other-site-key', 'studio-draft-backup']);
  });

  it('asks before clearing, can be cancelled, and says what happened', async () => {
    const { device, keys } = store({ 'saved-listings': '[]', 'privacy-prefs': '{}' });
    render(<DeviceData store={device} />);
    const list = await screen.findByRole('list', { name: 'Kept in this browser' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Clear everything on this device' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(keys()).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Clear everything on this device' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear everything' }));
    expect(keys()).toEqual([]);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Everything kept in this browser was cleared.',
    );
    expect(screen.getByText('Nothing is kept in this browser.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Clear everything on this device' })).toBeDisabled();
  });

  it('says plainly that account download and deletion do not exist yet', async () => {
    render(<DeviceData store={store({}).device} />);
    expect(await screen.findByText('Delete your account')).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent('None of these is available yet');
  });
});
