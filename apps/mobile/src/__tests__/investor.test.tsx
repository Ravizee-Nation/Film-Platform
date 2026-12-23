// Slice 24: the investor and project-partnership demonstration on the phone.
import type { InvestorOverview, InvestorProject } from '@film/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { InvestorProjectScreen } from '../screens/InvestorProjectScreen';
import { InvestorScreen } from '../screens/InvestorScreen';

const project = (state: 'none' | 'granted') => ({
  id: 'p1',
  title: 'The Crossing',
  format: 'Limited series',
  stage: 'Development' as const,
  logline: 'A ferry route becomes the centre of a missing-person case.',
  ownerName: 'Lena Park',
  location: 'Glasgow',
  openTo: ['Co-production partner' as const],
  access: state === 'granted' ? { state, expiresOn: '2027-01-13' } : { state },
  saved: false,
});
const overview: InvestorOverview = {
  viewer: { name: 'Priya Nair', organization: 'Kestrel Screen Partners' },
  status: { state: 'approved' },
  projects: [project('granted')],
  requests: [
    {
      id: 'r1',
      projectId: 'p1',
      projectTitle: 'The Crossing',
      status: 'granted',
      requestedAt: '2026-12-14T09:00:00.000Z',
    },
  ],
  introductions: [],
  demo: true,
};
const detail = (state: 'none' | 'granted'): InvestorProject => ({
  project: project(state),
  summary: 'A six-part crime drama.',
  team: [{ name: 'Lena Park', role: 'Writer' }],
  room:
    state === 'granted'
      ? {
          documents: [
            { id: 'd', label: 'Pilot script', kind: 'Script', pages: 58, addedOn: '2026-12-11' },
          ],
        }
      : null,
  demo: true,
});

describe('InvestorScreen', () => {
  it('states that nothing is an offer, shows status and opens a project', async () => {
    const onOpenProject = jest.fn();
    await render(
      <InvestorScreen load={async () => ({ ok: true, overview })} onOpenProject={onOpenProject} />,
    );
    expect(await screen.findByText(/nothing here is an offer/)).toBeOnTheScreen();
    expect(
      screen.getByText(/Priya Nair, Kestrel Screen Partners: Approved by the agency/),
    ).toBeOnTheScreen();
    expect(screen.getByText(/does not let you invest, pledge, pay or sign/)).toBeOnTheScreen();
    expect(screen.getByTestId('request-r1')).toHaveTextContent(/The Crossing: Access granted/);
    expect(screen.getByText('You have not asked for an introduction.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: /^The Crossing/ }));
    expect(onOpenProject).toHaveBeenCalledWith('p1');
  });

  it('says the area is not open when demonstration content is off', async () => {
    await render(
      <InvestorScreen
        load={async () => ({ ok: false, reason: 'not_found' })}
        onOpenProject={jest.fn()}
      />,
    );
    expect(await screen.findByText('This area is not open')).toBeOnTheScreen();
  });
});

describe('InvestorProjectScreen', () => {
  it('with access, says the room is open and how many documents, without naming them', async () => {
    const load = jest.fn(async () => ({ ok: true as const, detail: detail('granted') }));
    await render(<InvestorProjectScreen id="p1" load={load} />);
    expect(await screen.findByTestId('investor-access')).toHaveTextContent(
      'Access granted until 13 Jan 2027',
    );
    expect(load).toHaveBeenCalledWith('p1');
    expect(screen.getByTestId('investor-room')).toHaveTextContent(/^Open: 1 document\./);
    expect(screen.queryByText('Pilot script')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('without access, the room is closed; an unavailable project says so', async () => {
    const first = await render(
      <InvestorProjectScreen id="p1" load={async () => ({ ok: true, detail: detail('none') })} />,
    );
    expect(await screen.findByTestId('investor-room')).toHaveTextContent(/^Closed to you\./);
    await first.unmount();
    await render(
      <InvestorProjectScreen id="x" load={async () => ({ ok: false, reason: 'not_found' })} />,
    );
    expect(await screen.findByText('This project is not available')).toBeOnTheScreen();
  });
});
