// Slice 18: public project and organization pages.
import type { OrganizationDetail, ProjectDetail } from '@film/contracts';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrganizationView, ProjectView } from './DirectoryPages';

const project: ProjectDetail = {
  type: 'project',
  id: 'proj-1',
  title: 'Salt Road',
  format: 'Feature film',
  stage: 'Pre-production',
  logline: 'A daughter returns to the coast.',
  ownerName: 'Northlight Pictures',
  location: 'Manchester',
  seeking: ['actor'],
  synthetic: true,
  owner: { type: 'organization', id: 'org-1', name: 'Northlight Pictures' },
  synopsis: 'Shooting on the north-east coast.',
  team: [
    { name: 'Diego Ruiz', role: 'Composer', profileId: 'mem-diego' },
    { name: 'Northlight Pictures', role: 'Production company', profileId: null },
  ],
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
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href');

describe('ProjectView', () => {
  it('links the owner, team members with profiles, and open listings', () => {
    render(<ProjectView project={project} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Salt Road' })).toBeInTheDocument();
    expect(href('Northlight Pictures')).toBe('/organizations/org-1');
    expect(href('Diego Ruiz')).toBe('/people/mem-diego');
    expect(href('Lead role: Mara')).toBe('/opportunities/opp-1');
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('names materials and how they are shared, with no link or button to open one', () => {
    render(<ProjectView project={project} />);
    const materials = screen.getByRole('region', { name: 'Materials' });
    expect(
      within(materials).getByText('1 of 2 materials are shared on request.'),
    ).toBeInTheDocument();
    expect(within(materials).getByText('On request')).toBeInTheDocument();
    expect(within(materials).getByRole('note')).toHaveTextContent(
      'Materials are listed, not shown.',
    );
    expect(within(materials).queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('links a person who owns the project, and shows a plain name when there is no page', () => {
    const { rerender } = render(
      <ProjectView
        project={{ ...project, owner: { type: 'person', id: 'mem-kofi', name: 'Kofi Asante' } }}
      />,
    );
    expect(href('Kofi Asante')).toBe('/people/mem-kofi');
    rerender(
      <ProjectView
        project={{
          ...project,
          listings: [],
          materials: [],
          owner: { type: 'person', id: null, name: 'Kofi Asante' },
        }}
      />,
    );
    expect(screen.queryByRole('link', { name: 'Kofi Asante' })).toBeNull();
    expect(screen.getByText('No materials have been added.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Open opportunities on this project' })).toBeNull();
  });
});

describe('OrganizationView', () => {
  it('explains verification and lists open listings with deadlines, and projects', () => {
    render(<OrganizationView organization={organization} />);
    expect(screen.getByText('✓ Verified partner')).toBeInTheDocument();
    expect(
      screen.getByText(/has checked that this organization is who it says it is/),
    ).toBeInTheDocument();
    const open = screen.getByRole('region', { name: 'Open opportunities' });
    expect(within(open).getByRole('listitem')).toHaveTextContent(
      'Lead role: Mara · Casting call · closes 15 Jan 2027',
    );
    expect(href('Lead role: Mara')).toBe('/opportunities/opp-1');
    expect(href('Salt Road')).toBe('/projects/proj-1');
  });

  it('says when an organization is not verified and has nothing open', () => {
    render(
      <OrganizationView
        organization={{
          ...organization,
          verified: false,
          listings: [],
          projects: [],
          location: '',
        }}
      />,
    );
    expect(screen.getByText('Not yet verified')).toBeInTheDocument();
    expect(screen.getByText(/can only ask for collaborators/)).toBeInTheDocument();
    expect(screen.getByText('Nothing is open at the moment.')).toBeInTheDocument();
    expect(screen.getByText('Studio')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Projects' })).toBeNull();
  });
});
