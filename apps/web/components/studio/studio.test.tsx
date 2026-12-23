import type { StudioSharing } from '@film/contracts';
import type { SampleStudioResult } from '@film/contracts';
import { emptyStudio, type StudioDraft } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserStudioStorage, type StudioStorage } from '../../lib/studio-storage';
import { CreditsEditor } from './CreditsEditor';
import { ItemsEditor } from './ItemsEditor';
import { MyProfile } from './MyProfile';
import { ProfileEditor } from './ProfileEditor';
import { StudioOverview, type SampleLoader } from './StudioOverview';
import { Sharing } from './Sharing';
import { StudioShell } from './StudioShell';

const sample: StudioDraft = {
  ...emptyStudio(),
  name: 'Lena Park',
  headline: 'Screenwriter',
  location: 'Glasgow',
  about: 'Writes grounded character drama about work and family.',
  disciplines: ['screenwriter', 'script_editor'],
  primaryDiscipline: 'screenwriter',
  skills: ['Feature drama', 'Script notes', 'Adaptation'],
  languages: ['English'],
  credits: [
    { id: 'credit-1', title: 'Small Hours', role: 'Writer', year: 2024, format: 'Short film' },
    { id: 'credit-2', title: 'Salt Road', role: 'Writer', year: 2027, format: 'Feature film' },
  ],
  portfolio: [
    {
      id: 'item-1',
      title: 'Writing sample',
      kind: 'document',
      description: 'Ten pages',
      visibility: 'public',
    },
    {
      id: 'item-2',
      title: 'Table read',
      kind: 'video',
      description: 'Six actors',
      visibility: 'members',
    },
    {
      id: 'item-3',
      title: 'Studio headshot',
      kind: 'image',
      description: 'Portrait',
      visibility: 'private',
    },
  ],
  works: [
    {
      id: 'work-1',
      title: 'Salt Road',
      kind: 'screenplay',
      logline: 'A ferry worker drives north.',
      visibility: 'on_request',
    },
  ],
  sample: true,
};

function memory(initial?: unknown) {
  const data: { value: unknown; writes: number } = { value: initial ?? null, writes: 0 };
  const storage: StudioStorage = {
    read: () => data.value,
    write: (draft) => {
      data.value = JSON.parse(JSON.stringify(draft));
      data.writes += 1;
    },
    clear: () => {
      data.value = null;
    },
  };
  return { storage, data, saved: () => data.value as StudioDraft };
}

describe('StudioShell', () => {
  it('names the page, says nothing is published and marks the current studio page', () => {
    render(
      <StudioShell current="credits">
        <p>child</p>
      </StudioShell>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Creator Studio: Credits');
    expect(screen.getByRole('note')).toHaveTextContent('Nothing is published, uploaded or sent');
    const nav = screen.getByRole('navigation', { name: 'Creator Studio' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Overview',
      'Profile',
      'Credits',
      'Portfolio',
      'Written works',
      'Projects',
      'Sharing',
    ]);
    expect(within(nav).getByRole('link', { name: 'Credits' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });
});

describe('StudioOverview', () => {
  const ok = (studio: unknown): SampleStudioResult => ({ ok: true, studio: studio as StudioDraft });

  it('an empty studio offers a start and the sample, and saves nothing', async () => {
    const { storage, data } = memory();
    render(<StudioOverview storage={storage} loadSample={vi.fn<SampleLoader>()} />);
    expect(await screen.findByRole('heading', { name: 'Your studio is empty' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Start your profile' })).toHaveAttribute(
      'href',
      '/studio/profile',
    );
    expect(data.writes).toBe(0);
  });

  it('loading the sample fills the studio, says it is fictional and saves it', async () => {
    const { storage, saved } = memory();
    const loadSample = vi.fn<SampleLoader>().mockResolvedValue(ok(sample));
    render(<StudioOverview storage={storage} loadSample={loadSample} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Load a sample studio' }));
    expect(await screen.findByRole('heading', { name: 'Profile strength' })).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent('Lena Park is fictional');
    expect(screen.getByRole('status')).toHaveTextContent('Sample studio loaded');
    await waitFor(() => expect(saved()).toEqual(sample));
  });

  it.each([
    ['unavailable', "We couldn't load the sample. Check your connection and try again."],
    ['not_found', 'Sample content is switched off here.'],
  ] as const)('a sample that fails (%s) says why and changes nothing', async (reason, message) => {
    const { storage, data } = memory();
    const loadSample = vi.fn<SampleLoader>().mockResolvedValue({ ok: false, reason });
    render(<StudioOverview storage={storage} loadSample={loadSample} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Load a sample studio' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(data.value).toBeNull();
    expect(screen.getByRole('button', { name: 'Load a sample studio' })).toBeEnabled();
  });

  it('a sample that is not a valid studio is refused', async () => {
    const { storage, data } = memory();
    const loadSample = vi.fn<SampleLoader>().mockResolvedValue(ok({ ...sample, version: 9 }));
    render(<StudioOverview storage={storage} loadSample={loadSample} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Load a sample studio' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the sample");
    expect(data.value).toBeNull();
  });

  it('shows strength, the next steps with what is needed, and counts by visibility', async () => {
    const { storage } = memory({ ...emptyStudio(), headline: 'Actor', location: 'Leeds' });
    render(<StudioOverview storage={storage} />);
    const strength = await screen.findByRole('region', { name: 'Profile strength' });
    expect(within(strength).getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '1 of 7 steps done',
    );
    expect(strength).toHaveTextContent('14%');
    const steps = within(strength).getAllByRole('listitem');
    expect(steps[0]).toHaveTextContent('Add the name you work under');
    expect(steps[0]).toHaveTextContent('Needed');
    expect(within(steps[0]!).getByRole('link')).toHaveAttribute('href', '/studio/profile');
    expect(within(strength).getByRole('link', { name: 'Add a credit' })).toHaveAttribute(
      'href',
      '/studio/credits',
    );
    expect(strength).toHaveTextContent('can be previewed once the steps marked Needed are done');
    expect(screen.queryByRole('link', { name: /as a visitor would/ })).not.toBeInTheDocument();
  });

  it('a complete studio links to the preview and summarises who can see what', async () => {
    const { storage } = memory(sample);
    render(<StudioOverview storage={storage} />);
    const strength = await screen.findByRole('region', { name: 'Profile strength' });
    expect(strength).toHaveTextContent('Every step is done.');
    expect(within(strength).getByRole('link', { name: /as a visitor would/ })).toHaveAttribute(
      'href',
      '/profile',
    );
    const visibility = screen.getByRole('region', { name: 'Who can see your work' });
    const terms = within(visibility)
      .getAllByRole('term')
      .map((term) => term.textContent);
    expect(terms).toEqual(['Only me', 'On request', 'Members', 'Public']);
    const counts = within(visibility)
      .getAllByRole('definition')
      .map((d) => d.textContent);
    expect(counts.map((text) => text!.split(' · ')[0])).toEqual([
      '1 item',
      '1 item',
      '1 item',
      '1 item',
    ]);
    const sections = screen.getByRole('region', { name: 'Your studio' });
    expect(sections).toHaveTextContent('2 credits');
    expect(sections).toHaveTextContent('3 items');
    expect(sections).toHaveTextContent('1 work');
  });

  it('clearing asks first, can be cancelled, and then removes the draft from the device', async () => {
    const { storage, data } = memory(sample);
    render(<StudioOverview storage={storage} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Clear studio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep my studio' }));
    expect(data.value).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear studio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear everything' }));
    expect(await screen.findByRole('heading', { name: 'Your studio is empty' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Studio cleared from this device.');
    await waitFor(() => expect(data.value).toBeNull());
  });

  it('a stored value that is not a studio is ignored', async () => {
    const { storage } = memory({ name: 'x', version: 7 });
    render(<StudioOverview storage={storage} />);
    expect(await screen.findByRole('heading', { name: 'Your studio is empty' })).toBeVisible();
  });
});

describe('ProfileEditor', () => {
  it('says what is needed, and saves the basics as they are typed', async () => {
    const { storage, saved } = memory();
    render(<ProfileEditor storage={storage} />);
    const needed = await screen.findByRole('note', {
      name: 'Needed before your profile can be shown',
    });
    expect(
      within(needed)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Add the name you work under.', 'Choose at least one discipline.']);
    fireEvent.change(screen.getByLabelText('Name you work under'), {
      target: { value: 'Amara Okafor' },
    });
    fireEvent.change(screen.getByLabelText('About (optional)'), { target: { value: 'Actor.' } });
    fireEvent.change(screen.getByLabelText('Availability'), { target: { value: 'limited' } });
    await waitFor(() =>
      expect(saved()).toMatchObject({
        name: 'Amara Okafor',
        about: 'Actor.',
        availability: 'limited',
      }),
    );
    expect(screen.getByText('6 of 600 characters')).toBeVisible();
    expect(within(needed).getAllByRole('listitem')).toHaveLength(1);
  });

  it('several disciplines can be chosen; the first is primary and the primary can be changed', async () => {
    const { storage, saved } = memory({ ...emptyStudio(), name: 'Amara Okafor' });
    render(<ProfileEditor storage={storage} />);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Actor' }));
    expect(screen.queryByRole('group', { name: 'Primary discipline' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vocalist' }));
    const primary = screen.getByRole('group', { name: 'Primary discipline' });
    expect(within(primary).getByRole('radio', { name: 'Actor' })).toBeChecked();
    fireEvent.click(within(primary).getByRole('radio', { name: 'Vocalist' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Vocalist is now your primary discipline.',
    );
    await waitFor(() =>
      expect(saved()).toMatchObject({
        disciplines: ['actor', 'vocalist'],
        primaryDiscipline: 'vocalist',
      }),
    );
    expect(screen.queryByRole('note', { name: /Needed before/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vocalist' }));
    await waitFor(() => expect(saved()).toMatchObject({ primaryDiscipline: 'actor' }));
  });

  it('at the limit, other disciplines are disabled until one is removed', async () => {
    const { storage } = memory({
      ...emptyStudio(),
      disciplines: ['actor', 'dancer', 'vocalist', 'composer', 'director', 'editor'],
      primaryDiscipline: 'actor',
    });
    render(<ProfileEditor storage={storage} />);
    expect(await screen.findByRole('checkbox', { name: 'Gaffer' })).toBeDisabled();
    expect(screen.getByText(/6 of 6 chosen\. Remove one to choose another\./)).toBeVisible();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Dancer' }));
    expect(screen.getByRole('checkbox', { name: 'Gaffer' })).toBeEnabled();
  });

  it('skills are added with the button or Enter, refused when duplicated, and removable', async () => {
    const { storage, saved } = memory({ ...emptyStudio(), skills: ['Editing'] });
    render(<ProfileEditor storage={storage} />);
    const input = await screen.findByLabelText('Skills');
    fireEvent.change(input, { target: { value: ' Stage combat ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add skill' }));
    expect(screen.getByRole('status')).toHaveTextContent('Stage combat added.');
    expect(input).toHaveValue('');
    fireEvent.change(input, { target: { value: 'editing' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveAccessibleDescription(/"editing" is already on your list\./);
    expect(screen.getByRole('alert')).toHaveTextContent('"editing" is already on your list.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Remove Editing' }));
    await waitFor(() => expect(saved().skills).toEqual(['Stage combat']));
    fireEvent.change(screen.getByLabelText('Languages'), { target: { value: 'Igbo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add language' }));
    await waitFor(() => expect(saved().languages).toEqual(['Igbo']));
  });
});

describe('CreditsEditor', () => {
  it('explains the empty list, then adds a credit and returns to the title', async () => {
    const { storage, saved } = memory();
    render(<CreditsEditor storage={storage} currentYear={2026} />);
    expect(await screen.findByText(/No credits yet/)).toBeVisible();
    fireEvent.change(screen.getByLabelText('Production title'), { target: { value: 'Salt Road' } });
    fireEvent.change(screen.getByLabelText('Your role'), { target: { value: 'Writer' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2027' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add credit' }));
    expect(screen.getByRole('status')).toHaveTextContent('Salt Road added.');
    const list = screen.getByRole('region', { name: 'Your credits' });
    expect(within(list).getByRole('listitem')).toHaveTextContent('Salt RoadWriter · 2027');
    expect(screen.getByLabelText('Production title')).toHaveValue('');
    expect(screen.getByLabelText('Production title')).toHaveFocus();
    await waitFor(() =>
      expect(saved().credits).toEqual([
        { id: 'credit-1', title: 'Salt Road', role: 'Writer', year: 2027, format: '' },
      ]),
    );
  });

  it('a credit with problems is not added: each is listed, linked and marked on its field', async () => {
    const { storage, data } = memory();
    render(<CreditsEditor storage={storage} currentYear={2026} />);
    fireEvent.change(await screen.findByLabelText('Year'), { target: { value: '2040' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add credit' }));
    const summary = screen.getByRole('alert');
    expect(summary).toHaveTextContent('3 things need attention');
    expect(within(summary).getByRole('link', { name: 'Add your role on it.' })).toHaveAttribute(
      'href',
      '#credit-role',
    );
    await waitFor(() => expect(summary).toHaveFocus());
    const year = screen.getByLabelText('Year');
    expect(year).toHaveAttribute('aria-invalid', 'true');
    expect(year).toHaveAccessibleDescription('Enter a year between 1900 and 2028.');
    expect(year).toHaveAccessibleName('Year');
    expect(data.value).toBeNull();
  });

  it('lists the newest first and removes one by name', async () => {
    const { storage, saved } = memory(sample);
    render(<CreditsEditor storage={storage} currentYear={2026} />);
    const list = await screen.findByRole('region', { name: 'Your credits' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([expect.stringContaining('Salt Road'), expect.stringContaining('Small Hours')]);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Small Hours (2024)' }));
    expect(screen.getByRole('status')).toHaveTextContent('Small Hours removed.');
    await waitFor(() => expect(saved().credits.map((credit) => credit.id)).toEqual(['credit-2']));
  });
});

describe('ItemsEditor: portfolio', () => {
  it('says files cannot be uploaded yet and offers all four visibility levels, private first', async () => {
    const { storage } = memory();
    render(<ItemsEditor mode="portfolio" storage={storage} />);
    expect(await screen.findByText(/Files cannot be uploaded yet/)).toBeVisible();
    const who = screen.getByLabelText('Who can see it');
    expect(who).toHaveValue('private');
    expect(
      within(who)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Only me', 'On request', 'Members', 'Public']);
    expect(who).toHaveAccessibleDescription('Nobody else can see this.');
    fireEvent.change(who, { target: { value: 'public' } });
    expect(who).toHaveAccessibleDescription('Anyone who opens your profile can see this.');
  });

  it('an item is private unless the member chooses otherwise, and needs the rights confirmation', async () => {
    const { storage, saved, data } = memory();
    render(<ItemsEditor mode="portfolio" storage={storage} />);
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'Showreel' } });
    fireEvent.change(screen.getByLabelText('What it shows'), {
      target: { value: 'Two scenes from a short drama' },
    });
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'video' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
    const summary = screen.getByRole('alert');
    expect(summary).toHaveTextContent('One thing needs attention');
    expect(
      within(summary).getByRole('link', { name: 'Confirm that this is yours to show.' }),
    ).toHaveAttribute('href', '#portfolio-rights');
    expect(data.value).toBeNull();

    fireEvent.click(screen.getByRole('checkbox', { name: /I made this/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add item' }));
    expect(screen.getByRole('status')).toHaveTextContent('Showreel added as Only me.');
    await waitFor(() =>
      expect(saved().portfolio).toEqual([
        {
          id: 'item-1',
          title: 'Showreel',
          kind: 'video',
          description: 'Two scenes from a short drama',
          visibility: 'private',
        },
      ]),
    );
    expect(screen.getByRole('checkbox', { name: /I made this/ })).not.toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('visibility can be changed per item, and an item can be removed', async () => {
    const { storage, saved } = memory(sample);
    render(<ItemsEditor mode="portfolio" storage={storage} />);
    const headshot = await screen.findByLabelText('Who can see Studio headshot');
    expect(headshot).toHaveValue('private');
    fireEvent.change(headshot, { target: { value: 'members' } });
    expect(screen.getByRole('status')).toHaveTextContent('Studio headshot is now Members.');
    fireEvent.click(screen.getByRole('button', { name: 'Remove Table read' }));
    await waitFor(() =>
      expect(saved().portfolio.map((item) => [item.id, item.visibility])).toEqual([
        ['item-1', 'public'],
        ['item-3', 'members'],
      ]),
    );
    expect(saved().works).toEqual(sample.works);
  });

  it('an item can be edited in place: same id and position, rights confirmed again', async () => {
    const { storage, saved } = memory(sample);
    render(<ItemsEditor mode="portfolio" storage={storage} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Table read' }));
    expect(screen.getByRole('heading', { name: 'Edit Table read' })).toBeVisible();
    expect(screen.getByLabelText('Title')).toHaveValue('Table read');
    expect(screen.getByRole('checkbox', { name: /I made this/ })).not.toBeChecked();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Table read, act one' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confirm that this is yours to show.',
    );
    expect(saved().portfolio[1]!.title).toBe('Table read');
    fireEvent.click(screen.getByRole('checkbox', { name: /I made this/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('status')).toHaveTextContent('Table read, act one updated.');
    await waitFor(() =>
      expect(saved().portfolio.map((item) => [item.id, item.title])).toEqual([
        ['item-1', 'Writing sample'],
        ['item-2', 'Table read, act one'],
        ['item-3', 'Studio headshot'],
      ]),
    );
    expect(saved().portfolio[1]!.visibility).toBe(sample.portfolio[1]!.visibility);
    expect(screen.getByRole('heading', { name: 'Add a portfolio item' })).toBeVisible();
    expect(screen.getByLabelText('Title')).toHaveValue('');
  });

  it('an edit can be cancelled, and removing the entry being edited ends the edit', async () => {
    const { storage, saved } = memory(sample);
    render(<ItemsEditor mode="works" storage={storage} />);
    const first = sample.works[0]!.title;
    fireEvent.click(await screen.findByRole('button', { name: `Edit ${first}` }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Changed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('heading', { name: 'Add a work' })).toBeVisible();
    expect(saved() ?? sample).toMatchObject({ works: sample.works });
    fireEvent.click(screen.getByRole('button', { name: `Edit ${first}` }));
    fireEvent.click(screen.getByRole('button', { name: `Remove ${first}` }));
    expect(screen.getByRole('heading', { name: 'Add a work' })).toBeVisible();
    await waitFor(() => expect(saved().works.map((work) => work.title)).not.toContain(first));
  });
});

describe('ItemsEditor: written works', () => {
  it('states that ownership stays with the member, and never offers Public', async () => {
    const { storage } = memory(sample);
    render(<ItemsEditor mode="works" storage={storage} />);
    expect(await screen.findByRole('note')).toHaveTextContent(
      'Your work stays yours. Listing it here does not transfer copyright',
    );
    for (const select of [
      screen.getByLabelText('Who can see it'),
      screen.getByLabelText('Who can see Salt Road'),
    ]) {
      expect(
        within(select)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['Only me', 'On request', 'Members']);
    }
  });

  it('a work needs a title and the rights confirmation; the logline is optional', async () => {
    const { storage, saved } = memory();
    render(<ItemsEditor mode="works" storage={storage} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add work' }));
    expect(screen.getByRole('alert')).toHaveTextContent('2 things need attention');
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'The Crossing' } });
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'treatment' } });
    fireEvent.change(screen.getByLabelText('Who can see it'), { target: { value: 'on_request' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /I wrote or made this work/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add work' }));
    expect(screen.getByRole('status')).toHaveTextContent('The Crossing added as On request.');
    await waitFor(() =>
      expect(saved().works).toEqual([
        {
          id: 'work-1',
          title: 'The Crossing',
          kind: 'treatment',
          logline: '',
          visibility: 'on_request',
        },
      ]),
    );
  });
});

describe('MyProfile', () => {
  it('with no studio, points to Creator Studio', async () => {
    render(<MyProfile storage={memory().storage} />);
    expect(
      await screen.findByRole('heading', { name: 'You have not started your profile' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open Creator Studio' })).toHaveAttribute(
      'href',
      '/studio',
    );
  });

  it('with a studio that is not ready, says what is missing', async () => {
    render(<MyProfile storage={memory({ ...emptyStudio(), about: 'Hello there.' }).storage} />);
    expect(
      await screen.findByRole('heading', { name: 'Your profile is not ready to show yet' }),
    ).toBeVisible();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Add the name you work under.',
      'Choose at least one discipline.',
    ]);
    expect(screen.getByRole('link', { name: 'Finish your profile' })).toHaveAttribute(
      'href',
      '/studio/profile',
    );
  });

  it('shows only what a visitor would receive: public items, a count of restricted ones, no works', async () => {
    render(<MyProfile storage={memory(sample).storage} />);
    const profile = await screen.findByRole('article', { name: 'Lena Park' });
    expect(within(profile).getByRole('note')).toHaveTextContent(
      'Preview: this is what a visitor would see. Lena Park is fictional. It is a draft on this device and is not published.',
    );
    expect(within(profile).getByRole('heading', { name: 'Lena Park', level: 2 })).toBeVisible();
    expect(within(profile).getByRole('img', { name: 'Ten pages' })).toBeVisible();
    expect(profile).toHaveTextContent('1 more item is shared with members only or on request.');
    expect(profile).not.toHaveTextContent('Table read');
    expect(profile).not.toHaveTextContent('Studio headshot');
    expect(profile).not.toHaveTextContent('A ferry worker drives north.');
    expect(profile).toHaveTextContent(
      '1 portfolio item is set to Only me and not mentioned to visitors. Written works never appear on your profile.',
    );
    const rows = within(profile).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      '2027Salt RoadWriterFeature film',
      '2024Small HoursWriterShort film',
    ]);
  });

  it('a profile with only the required steps still reads sensibly', async () => {
    const minimal = {
      ...emptyStudio(),
      name: 'Sam Reyes',
      disciplines: ['gaffer'],
      primaryDiscipline: 'gaffer',
    };
    render(<MyProfile storage={memory(minimal).storage} />);
    const profile = await screen.findByRole('article', { name: 'Sam Reyes' });
    expect(profile).toHaveTextContent('Gaffer · primary');
    expect(profile).toHaveTextContent('None listed yet');
    expect(profile).toHaveTextContent('No public portfolio items.');
    expect(profile).toHaveTextContent('No credits listed yet.');
    expect(profile).not.toHaveTextContent('fictional');
  });
});

describe('browserStudioStorage', () => {
  afterEach(() => window.localStorage.clear());

  it('round-trips a studio and survives corrupt data', () => {
    browserStudioStorage.write(sample);
    expect(browserStudioStorage.read()).toEqual(sample);
    window.localStorage.setItem('studio-draft', '{not json');
    expect(browserStudioStorage.read()).toBeNull();
    browserStudioStorage.clear();
    expect(window.localStorage.getItem('studio-draft')).toBeNull();
  });

  it('the studio works when browser storage is unavailable', async () => {
    const broken = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const blockedWrite = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(<ProfileEditor />);
    fireEvent.change(await screen.findByLabelText('Name you work under'), {
      target: { value: 'Amara' },
    });
    expect(screen.getByLabelText('Name you work under')).toHaveValue('Amara');
    broken.mockRestore();
    blockedWrite.mockRestore();
  });
});

describe('Sharing', () => {
  const party = (name: string, id: string | null = null) => ({
    name,
    kind: 'organization' as const,
    verified: true,
    id,
  });
  const sharing: StudioSharing = {
    viewer: { name: 'Lena Park', profileId: 'mem-lena' },
    demo: true,
    shares: [
      {
        id: 's1',
        recipient: party('Northlight Pictures', 'org-northlight'),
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
        recipient: party('Asante Films'),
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
        requester: party('Harbor Lane Casting', 'org-harbor-lane'),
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

  it('says how many can open the work now, and lists exactly what each can open', () => {
    render(<Sharing sharing={sharing} />);
    expect(
      screen.getByText('1 person or organization can open your work right now.'),
    ).toBeVisible();
    const active = screen.getByRole('list', { name: 'Who can open your work now (1)' });
    expect(within(active).getByText('Can open: Pitch deck, One-page synopsis')).toBeVisible();
    expect(
      within(active).getByText(/Sent with an application · Pitch decks wanted · since 15 Dec 2026/),
    ).toBeVisible();
    expect(within(active).getByRole('link', { name: 'Northlight Pictures' })).toHaveAttribute(
      'href',
      '/organizations/org-northlight',
    );
    expect(within(active).getByRole('link', { name: 'See the application' })).toHaveAttribute(
      'href',
      '/applications/app-1',
    );
  });

  it('shows ended access with when and why, separately', () => {
    render(<Sharing sharing={sharing} />);
    const ended = screen.getByRole('list', { name: 'Access that has ended (1)' });
    expect(
      within(ended).getByText('Access ended 10 Dec 2026. The application was closed.'),
    ).toBeVisible();
    expect(within(ended).queryByRole('link')).toBeNull();
  });

  it('shows a waiting request with its message, and offers no way to answer it yet', () => {
    render(<Sharing sharing={sharing} />);
    const waiting = screen.getByRole('region', { name: 'Requests waiting for you (1)' });
    expect(within(waiting).getByText('“We would like to read the full draft.”')).toBeVisible();
    expect(within(waiting).getByRole('note')).toHaveTextContent(
      'Until you approve a request, they can see only that the work exists.',
    );
    expect(screen.queryByRole('button')).toBeNull();
    const decided = screen.getByRole('list', { name: 'Requests you have answered (1)' });
    expect(within(decided).getByText('Declined')).toBeVisible();
    expect(within(decided).getByRole('link', { name: 'Kofi Asante' })).toHaveAttribute(
      'href',
      '/people/mem-kofi',
    );
  });

  it('with nothing shared, says so plainly', () => {
    render(<Sharing sharing={{ ...sharing, shares: [], requests: [] }} />);
    expect(screen.getByText('Nobody else can open your work right now.')).toBeVisible();
    expect(screen.getByText('Nobody is waiting on an answer.')).toBeVisible();
    expect(screen.queryByRole('heading', { name: /Access that has ended/ })).toBeNull();
  });

  it('the shell shows the page’s own notice in place of the device-draft notice', () => {
    render(
      <StudioShell current="sharing" notice="Demonstration. Lena Park is fictional.">
        <p>x</p>
      </StudioShell>,
    );
    expect(screen.getByRole('note')).toHaveTextContent('Demonstration. Lena Park is fictional.');
    expect(screen.queryByText(/This is a draft on this device/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Sharing' })).toHaveAttribute('aria-current', 'page');
  });
});
