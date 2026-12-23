// Slice 23: registering an organization, and the owner-only plan and sign-in section.
import type { Workspace } from '@film/contracts';
import {
  emptyOrgRegistration,
  seatRolePermissions,
  type OrgRegistration,
  type SeatRole,
} from '@film/domain';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { OrgRegistrationStorage } from '../../lib/org-registration-storage';
import { RegisterOrganization } from './RegisterOrganization';
import { Plan } from './Sections';

function memory(initial: unknown = null) {
  const data = { value: initial };
  const storage: OrgRegistrationStorage = {
    read: () => data.value,
    write: (draft) => (data.value = draft),
    clear: () => (data.value = null),
  };
  return { storage, saved: () => data.value as OrgRegistration | null };
}
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function workspaceFor(viewingAs: SeatRole): Workspace {
  const permissions = [...seatRolePermissions[viewingAs]];
  const seesTeam = permissions.includes('team.read');
  return {
    viewer: { name: 'Maya Collins' },
    organization: {
      id: 'org-harbor-lane',
      name: 'Harbor Lane Casting',
      kind: 'Casting company',
      location: 'Liverpool',
      about: 'Casting for television drama.',
      verified: true,
    },
    seat: 'owner',
    viewingAs,
    permissions,
    listings: [],
    verification: null,
    team: seesTeam
      ? {
          seats: [
            { id: 's1', name: 'Maya Collins', role: 'owner', status: 'active', you: true },
            { id: 's2', name: 'Dev Rao', role: 'recruiter', status: 'active', you: false },
          ],
          seatLimit: 5,
        }
      : null,
    synthetic: true,
  };
}

describe('RegisterOrganization', () => {
  it('lists what is missing, linked to each field, and never pre-ticks the authorization', async () => {
    const { storage } = memory();
    render(<RegisterOrganization storage={storage} />);
    expect(
      await screen.findByRole('checkbox', {
        name: 'I am authorized to act for this organization.',
      }),
    ).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Check my draft' }));
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('heading')).toHaveTextContent('5 things need attention');
    expect(
      within(alert).getByRole('link', { name: 'Enter the organization’s name.' }),
    ).toHaveAttribute('href', '#org-name');
    expect(screen.getByLabelText('Organization name')).toBeInvalid();
    expect(screen.queryByText('Your draft is complete')).toBeNull();
  });

  it('keeps the draft on the device, checks it, and says nothing was sent', async () => {
    const { storage, saved } = memory();
    render(<RegisterOrganization storage={storage} />);
    await screen.findByLabelText('Organization name');
    type('Organization name', 'Tideline Pictures');
    type('City', 'Bristol');
    type('What the organization does', 'An independent company making short documentaries.');
    type('Your role there', 'Producer');
    type('Website (optional)', 'http://tideline.example');
    fireEvent.click(screen.getByRole('checkbox', { name: /I am authorized/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Check my draft' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('One thing needs attention');
    type('Website (optional)', 'https://tideline.example');
    fireEvent.click(screen.getByRole('button', { name: 'Check my draft' }));
    const result = await screen.findByRole('status');
    expect(result).toHaveTextContent('Nothing was sent.');
    expect(saved()).toMatchObject({ name: 'Tideline Pictures', authorized: true });
    expect(screen.getByText(/Verified organizations can publish/)).toBeVisible();
  });

  it('restores a stored draft and can discard it', async () => {
    const { storage, saved } = memory({ ...emptyOrgRegistration(), name: 'Tideline Pictures' });
    render(<RegisterOrganization storage={storage} />);
    expect(await screen.findByLabelText('Organization name')).toHaveValue('Tideline Pictures');
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    expect(screen.getByLabelText('Organization name')).toHaveValue('');
    expect(saved()).toBeNull();
  });
});

describe('Plan', () => {
  it('tells the Owner that no plan, price, payment or single sign-on exists, with nothing to press', () => {
    render(<Plan workspace={workspaceFor('owner')} />);
    expect(screen.getByRole('note')).toHaveTextContent('No plans, prices or payments exist.');
    expect(screen.getByText('None. No plans or prices have been set.')).toBeVisible();
    expect(screen.getByText('None. Nothing has been charged.')).toBeVisible();
    expect(screen.getByText(/^2 of 5 in use\./)).toBeVisible();
    expect(screen.getByText('Off. Not available yet.')).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.body.textContent).not.toMatch(/[$£€]\s?\d/);
  });

  it('is restricted for every other seat', () => {
    for (const role of ['admin', 'recruiter', 'reviewer'] as const) {
      const view = render(<Plan workspace={workspaceFor(role)} />);
      expect(screen.queryByText('Plan and invoices')).toBeNull();
      expect(screen.getByText('Only the Owner seat can see this')).toBeVisible();
      view.unmount();
    }
  });
});
