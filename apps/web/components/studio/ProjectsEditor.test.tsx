// Slice 20: the Creator Studio project editor.
import type { StudioProject } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ProjectsStorage } from '../../lib/projects-storage';
import { ProjectsEditor } from './ProjectsEditor';

const stored: StudioProject = {
  id: 'project-1',
  title: 'Night Ferry',
  format: 'Series',
  stage: 'Development',
  location: 'Glasgow',
  logline: 'A ferry crew works the last winter of a route.',
  synopsis: '',
  seeking: ['director'],
  team: [{ name: 'Lena Park', role: 'Writer' }],
  materials: [
    { label: 'Series outline', access: 'public' },
    { label: 'Budget notes', access: 'private' },
  ],
  visibility: 'public',
};

function memory(initial: unknown = null) {
  const data = { value: initial };
  const storage: ProjectsStorage = {
    read: () => data.value,
    write: (projects) => {
      data.value = JSON.parse(JSON.stringify(projects));
    },
  };
  return { storage, saved: () => (data.value ?? []) as StudioProject[] };
}
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('ProjectsEditor', () => {
  it('says nothing is uploaded, and a new project starts as Only me', async () => {
    const { storage } = memory();
    render(<ProjectsEditor storage={storage} />);
    expect(await screen.findByText('No projects yet. Add the first one below.')).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent('No file is uploaded');
    const who = screen.getByLabelText('Who can see the project');
    expect(who).toHaveValue('private');
    expect(who).toHaveAccessibleDescription('Nobody else can see this project.');
  });

  it('a project needs a title, a logline and the confirmation; each problem is listed and linked', async () => {
    const { storage, saved } = memory();
    render(<ProjectsEditor storage={storage} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add project' }));
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('heading')).toHaveTextContent('3 things need attention');
    expect(within(alert).getByRole('link', { name: 'Give the project a title.' })).toHaveAttribute(
      'href',
      '#project-title',
    );
    expect(screen.getByLabelText('Title')).toBeInvalid();
    expect(saved()).toEqual([]);
  });

  it('adds a project with a team, materials and what it is looking for', async () => {
    const { storage, saved } = memory();
    render(<ProjectsEditor storage={storage} />);
    await screen.findByRole('button', { name: 'Add project' });
    type('Title', 'Night Ferry');
    type('Logline', 'A ferry crew works the last winter of a route.');
    fireEvent.change(screen.getByLabelText('Format'), { target: { value: 'Series' } });

    fireEvent.change(screen.getByLabelText('Discipline to add'), { target: { value: 'director' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add discipline' }));
    expect(screen.getByRole('button', { name: 'Add discipline' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Add person' }));
    expect(await screen.findByText('Add a name and their role on the project.')).toBeVisible();
    type('Name', 'Lena Park');
    type('Role on the project', 'Writer');
    fireEvent.click(screen.getByRole('button', { name: 'Add person' }));
    expect(screen.getByRole('list', { name: 'People on the project' })).toHaveTextContent(
      'Lena Park · Writer',
    );

    type('Material name', 'Pilot script');
    fireEvent.click(screen.getByRole('button', { name: 'Add material' }));
    expect(screen.getByLabelText('Who can see Pilot script')).toHaveValue('private');
    fireEvent.change(screen.getByLabelText('Who can see Pilot script'), {
      target: { value: 'on_request' },
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /This is my project/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add project' }));
    expect(screen.getByRole('status')).toHaveTextContent('Night Ferry added. Visible to: Only me.');
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(saved()[0]).toEqual({
      id: 'project-1',
      title: 'Night Ferry',
      format: 'Series',
      stage: 'Development',
      location: '',
      logline: 'A ferry crew works the last winter of a route.',
      synopsis: '',
      seeking: ['director'],
      team: [{ name: 'Lena Park', role: 'Writer' }],
      materials: [{ label: 'Pilot script', access: 'on_request' }],
      visibility: 'private',
    });
    expect(screen.getByLabelText('Title')).toHaveValue('');
    expect(
      screen.getByText(/Series · Development · Only me · 1 of 1 material named on the page/),
    ).toBeVisible();
  });

  it('edits a stored project in place, asking for the confirmation again, and can cancel', async () => {
    const { storage, saved } = memory([stored]);
    render(<ProjectsEditor storage={storage} />);
    expect(await screen.findByText(/Public · 1 of 2 materials named on the page/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Night Ferry' }));
    expect(screen.getByRole('heading', { name: 'Edit Night Ferry' })).toBeVisible();
    expect(screen.getByLabelText('Who can see Budget notes')).toHaveValue('private');
    type('Title', 'Night Ferry (working title)');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(saved()[0]!.title).toBe('Night Ferry');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Night Ferry' }));
    fireEvent.change(screen.getByLabelText('Who can see the project'), {
      target: { value: 'private' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove Series outline' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /This is my project/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('status')).toHaveTextContent('Night Ferry updated.');
    await waitFor(() => expect(saved()[0]!.visibility).toBe('private'));
    expect(saved()[0]).toMatchObject({
      id: 'project-1',
      materials: [{ label: 'Budget notes', access: 'private' }],
    });
  });

  it('removes a project, and ignores stored data that is not a project', async () => {
    const { storage, saved } = memory([stored, { id: 'x', title: 5 }]);
    render(<ProjectsEditor storage={storage} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Night Ferry' }));
    expect(screen.getByRole('status')).toHaveTextContent('Night Ferry removed.');
    await waitFor(() => expect(saved()).toEqual([]));
    expect(screen.getByText('No projects yet. Add the first one below.')).toBeVisible();
  });
});
