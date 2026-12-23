// Slice 20: the Creator Studio project editor on the phone.
import type { StudioProject } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createMemoryProjectsStore } from '../projects';
import { StudioProjectsScreen } from '../screens/StudioProjectsScreen';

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
  materials: [{ label: 'Series outline', access: 'public' }],
  visibility: 'public',
};

describe('StudioProjectsScreen', () => {
  it('a new project is Only me, and needs a title, a logline and the confirmation', async () => {
    const store = createMemoryProjectsStore();
    await render(<StudioProjectsScreen store={store} />);
    expect(screen.getByText(/No file is uploaded/)).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Only me, Who can see the project' })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Add project' }));
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('3 things need attention'),
    );
    expect(store.get()).toEqual([]);
  });

  it('adds a project with a material that starts private', async () => {
    const store = createMemoryProjectsStore();
    await render(<StudioProjectsScreen store={store} />);
    await fireEvent.changeText(screen.getByLabelText('Title'), 'Night Ferry');
    await fireEvent.changeText(screen.getByLabelText('Logline'), 'A ferry crew.');
    await fireEvent.press(screen.getByRole('radio', { name: 'Series, Format' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add material' }));
    expect(screen.getByText('Name the material, for example "Pilot script".')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Material name'), 'Pilot script');
    await fireEvent.press(screen.getByRole('button', { name: 'Add material' }));
    expect(screen.getByText('Pilot script · Only me')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('checkbox', { name: /This is my project/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add project' }));
    expect(screen.getByTestId('studio-status')).toHaveTextContent(
      'Night Ferry added. Visible to: Only me.',
    );
    expect(store.get()).toEqual([
      {
        id: 'project-1',
        title: 'Night Ferry',
        format: 'Series',
        stage: 'Development',
        location: '',
        logline: 'A ferry crew.',
        synopsis: '',
        seeking: [],
        team: [],
        materials: [{ label: 'Pilot script', access: 'private' }],
        visibility: 'private',
      },
    ]);
  });

  it('editing keeps the team and what the project is looking for; a project can be removed', async () => {
    const store = createMemoryProjectsStore([stored]);
    await render(<StudioProjectsScreen store={store} />);
    expect(screen.getByText(/Public · 1 of 1 material named on the page/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Night Ferry' }));
    await fireEvent.changeText(screen.getByLabelText('Title'), 'Night Ferry, series one');
    await fireEvent.press(screen.getByRole('radio', { name: 'Only me, Who can see the project' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /This is my project/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.get()[0]).toEqual({
      ...stored,
      title: 'Night Ferry, series one',
      visibility: 'private',
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Night Ferry, series one' }));
    expect(store.get()).toEqual([]);
  });
});
