// Slice 18: public project and organization screens.
import type {
  OrganizationDetail,
  OrganizationResult,
  ProjectDetail,
  ProjectResult,
} from '@film/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ResultCard } from '../components';
import { OrganizationScreen } from '../screens/OrganizationScreen';
import { ProjectScreen } from '../screens/ProjectScreen';

const project: ProjectDetail = {
  type: 'project',
  id: 'proj-1',
  title: 'Salt Road',
  format: 'Feature film',
  stage: 'Pre-production',
  logline: 'A daughter returns to the coast.',
  ownerName: 'Northlight Pictures',
  location: 'Manchester',
  seeking: ['actor', 'editor'],
  synthetic: true,
  owner: { type: 'organization', id: 'org-1', name: 'Northlight Pictures' },
  synopsis: 'Shooting on the north-east coast over six weeks.',
  team: [{ name: 'Diego Ruiz', role: 'Composer', profileId: 'mem-diego' }],
  materials: [
    { label: 'One-page synopsis', access: 'public' },
    { label: 'Shooting script', access: 'on_request' },
  ],
  listings: [{ id: 'opp-1', title: 'Lead role: Mara' }],
};
const organization: OrganizationDetail = {
  type: 'organization',
  id: 'org-1',
  name: 'Northlight Pictures',
  kind: 'Studio',
  location: 'Manchester',
  about: 'Develops and produces features.',
  verified: true,
  openOpportunities: 1,
  synthetic: true,
  listings: [
    { id: 'opp-1', title: 'Lead role: Mara', kind: 'Casting call', deadline: '2027-01-15' },
  ],
  projects: [{ id: 'proj-1', title: 'Salt Road', format: 'Feature film' }],
};
const handlers = () => ({
  onBack: jest.fn(),
  onOpenPerson: jest.fn(),
  onOpenOrganization: jest.fn(),
  onOpenListing: jest.fn(),
  onOpenProject: jest.fn(),
});

describe('ProjectScreen', () => {
  it('shows the project, names its materials without showing them, and opens its owner and listings', async () => {
    const on = handlers();
    await render(
      <ProjectScreen
        id="proj-1"
        load={async (): Promise<ProjectResult> => ({ ok: true, project })}
        {...on}
      />,
    );
    expect(await screen.findByRole('header', { name: 'Salt Road' })).toBeOnTheScreen();
    expect(
      screen.getByText(/This project and the people and organizations on it are fictional/),
    ).toBeOnTheScreen();
    expect(screen.getByText('Looking for: Actor, Editor')).toBeOnTheScreen();
    expect(screen.getByText('1 of 2 materials are shared on request.')).toBeOnTheScreen();
    expect(screen.getByText('• Shooting script · On request')).toBeOnTheScreen();
    expect(screen.getByText(/Materials are listed, not shown/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /request/i })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'View Northlight Pictures' }));
    expect(on.onOpenOrganization).toHaveBeenCalledWith('org-1');
    await fireEvent.press(screen.getByRole('button', { name: 'Lead role: Mara' }));
    expect(on.onOpenListing).toHaveBeenCalledWith('opp-1');
  });

  it('opens a person who owns the project, and offers no owner button without a page', async () => {
    const on = handlers();
    const owned = {
      ...project,
      owner: { type: 'person' as const, id: 'mem-kofi', name: 'Kofi Asante' },
    };
    const view = await render(
      <ProjectScreen id="proj-1" load={async () => ({ ok: true, project: owned })} {...on} />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'View Kofi Asante' }));
    expect(on.onOpenPerson).toHaveBeenCalledWith('mem-kofi');
    await view.rerender(
      <ProjectScreen
        id="proj-2"
        load={async () => ({
          ok: true,
          project: { ...owned, owner: { ...owned.owner, id: null } },
        })}
        {...on}
      />,
    );
    expect(await screen.findByText('By Kofi Asante')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'View Kofi Asante' })).toBeNull();
  });

  it('a missing project offers the way back; a failed load can be retried', async () => {
    const on = handlers();
    const load = jest
      .fn<Promise<ProjectResult>, [string]>()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: false, reason: 'not_found' });
    await render(<ProjectScreen id="x" load={load} {...on} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to Discover' }));
    expect(on.onBack).toHaveBeenCalled();
  });
});

describe('OrganizationScreen', () => {
  it('shows verification in words, open listings and projects', async () => {
    const on = handlers();
    await render(
      <OrganizationScreen
        id="org-1"
        load={async (): Promise<OrganizationResult> => ({ ok: true, organization })}
        {...on}
      />,
    );
    expect(await screen.findByRole('header', { name: 'Northlight Pictures' })).toBeOnTheScreen();
    expect(screen.getByText('✓ Verified partner')).toBeOnTheScreen();
    expect(
      screen.getByText(/has checked that this organization is who it says it is/),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Lead role: Mara' }));
    expect(on.onOpenListing).toHaveBeenCalledWith('opp-1');
    await fireEvent.press(screen.getByRole('button', { name: 'Salt Road · Feature film' }));
    expect(on.onOpenProject).toHaveBeenCalledWith('proj-1');
  });

  it('says so when an organization is not verified and has nothing open', async () => {
    await render(
      <OrganizationScreen
        id="org-2"
        load={async () => ({
          ok: true,
          organization: {
            ...organization,
            verified: false,
            listings: [],
            projects: [],
            synthetic: false,
          },
        })}
        {...handlers()}
      />,
    );
    expect(await screen.findByText('Not yet verified')).toBeOnTheScreen();
    expect(screen.getByText(/can only ask for collaborators/)).toBeOnTheScreen();
    expect(screen.getByText('Nothing is open at the moment.')).toBeOnTheScreen();
    expect(screen.queryByText(/Demonstration organization/)).toBeNull();
  });
});

describe('ResultCard', () => {
  it('opens projects and organizations from Discover', async () => {
    const on = { onOpenPerson: jest.fn(), onOpenProject: jest.fn(), onOpenOrganization: jest.fn() };
    const { owner: _o, synopsis: _s, team: _t, materials: _m, listings: _l, ...summary } = project;
    const view = await render(<ResultCard item={summary} {...on} />);
    await fireEvent.press(screen.getByTestId('result-proj-1'));
    expect(on.onOpenProject).toHaveBeenCalledWith('proj-1');
    const { listings: _x, projects: _y, ...org } = organization;
    await view.rerender(<ResultCard item={org} {...on} />);
    await fireEvent.press(screen.getByTestId('result-org-1'));
    expect(on.onOpenOrganization).toHaveBeenCalledWith('org-1');
  });
});
