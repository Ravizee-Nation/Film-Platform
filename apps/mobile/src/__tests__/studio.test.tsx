// Creator Studio and the member's own profile (slice 5).
import { emptyStudio, type StudioDraft } from '@film/domain';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { ProfileScreen } from '../screens/ProfileScreen';
import { StudioCreditsScreen } from '../screens/StudioCreditsScreen';
import { StudioItemsScreen } from '../screens/StudioItemsScreen';
import { StudioProfileScreen } from '../screens/StudioProfileScreen';
import { StudioScreen } from '../screens/StudioScreen';
import { createMemoryStudioStore, type SampleLoader } from '../studio';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
beforeEach(() => mockPush.mockClear());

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
const sampleLoader = () => jest.fn<ReturnType<SampleLoader>, Parameters<SampleLoader>>();

describe('the studio store', () => {
  it('tells every listener about a change, and stops after unsubscribing', () => {
    const store = createMemoryStudioStore();
    const listener = jest.fn();
    const stop = store.subscribe(listener);
    store.set(sample);
    expect(store.get()).toBe(sample);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    store.set(emptyStudio());
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('StudioScreen', () => {
  it('an empty studio says nothing is published and offers a start', async () => {
    const onOpen = jest.fn();
    await render(<StudioScreen store={createMemoryStudioStore()} onOpen={onOpen} />);
    expect(screen.getByText(/Nothing is published, uploaded or sent/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Your studio is empty' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Start your profile' }));
    expect(onOpen).toHaveBeenCalledWith('profile');
    expect(screen.queryByRole('button', { name: /publish|upload|send/i })).toBeNull();
  });

  it('loading the sample fills the studio and says it is fictional', async () => {
    const store = createMemoryStudioStore();
    const loadSample = sampleLoader().mockResolvedValue({ ok: true, studio: sample });
    await render(<StudioScreen store={store} loadSample={loadSample} onOpen={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Load a sample studio' }));
    expect(await screen.findByRole('header', { name: 'Profile strength' })).toBeOnTheScreen();
    expect(screen.getByText(/Lena Park is fictional/)).toBeOnTheScreen();
    expect(screen.getByTestId('studio-status')).toHaveTextContent(
      'Sample studio loaded. Everything in it is fictional.',
    );
    expect(store.get()).toEqual(sample);
  });

  it.each([
    ['unavailable', "We couldn't load the sample. Check your connection and try again."],
    ['not_found', 'Sample content is switched off here.'],
  ] as const)('a sample that fails (%s) says why and changes nothing', async (reason, message) => {
    const store = createMemoryStudioStore();
    const loadSample = sampleLoader().mockResolvedValue({ ok: false, reason });
    await render(<StudioScreen store={store} loadSample={loadSample} onOpen={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Load a sample studio' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(store.get()).toEqual(emptyStudio());
  });

  it('a sample that is not a valid studio is refused', async () => {
    const store = createMemoryStudioStore();
    const loadSample = sampleLoader().mockResolvedValue({
      ok: true,
      studio: { ...sample, version: 9 } as unknown as StudioDraft,
    });
    await render(<StudioScreen store={store} loadSample={loadSample} onOpen={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Load a sample studio' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/We couldn't load the sample/);
    expect(store.get()).toEqual(emptyStudio());
  });

  it('shows strength and the next steps, each opening its editor; no preview until ready', async () => {
    const onOpen = jest.fn();
    const store = createMemoryStudioStore({
      ...emptyStudio(),
      headline: 'Actor',
      location: 'Leeds',
    });
    await render(<StudioScreen store={store} onOpen={onOpen} />);
    expect(screen.getByRole('progressbar', { name: 'Profile strength' })).toHaveProp(
      'accessibilityValue',
      { min: 0, max: 7, now: 1, text: '14%, 1 of 7 steps done' },
    );
    await fireEvent.press(screen.getByRole('link', { name: /Add the name you work under/ }));
    expect(onOpen).toHaveBeenLastCalledWith('profile');
    await fireEvent.press(screen.getByRole('link', { name: /Add a credit/ }));
    expect(onOpen).toHaveBeenLastCalledWith('credits');
    expect(
      screen.getByText(/can be previewed once the steps marked Needed are done/),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /as a visitor would/ })).toBeNull();
  });

  it('a complete studio offers the preview, its sections, and counts by visibility', async () => {
    const onOpen = jest.fn();
    await render(<StudioScreen store={createMemoryStudioStore(sample)} onOpen={onOpen} />);
    expect(screen.getByText('Every step is done.')).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: 'See your profile as a visitor would' }),
    );
    expect(onOpen).toHaveBeenLastCalledWith('preview');
    await fireEvent.press(screen.getByRole('link', { name: /Written works/ }));
    expect(onOpen).toHaveBeenLastCalledWith('works');
    for (const level of ['Only me', 'On request', 'Members', 'Public']) {
      expect(screen.getByLabelText(new RegExp(`^${level}: 1 item\\.`))).toBeOnTheScreen();
    }
  });

  it('clearing asks first, can be cancelled, and then empties the studio', async () => {
    const store = createMemoryStudioStore(sample);
    await render(<StudioScreen store={store} onOpen={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear studio' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Keep my studio' }));
    expect(store.get()).toEqual(sample);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear studio' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, clear everything' }));
    expect(screen.getByRole('header', { name: 'Your studio is empty' })).toBeOnTheScreen();
    expect(store.get()).toEqual(emptyStudio());
  });
});

describe('StudioProfileScreen', () => {
  it('says what is needed and keeps the basics as they are typed', async () => {
    const store = createMemoryStudioStore();
    await render(<StudioProfileScreen store={store} />);
    expect(screen.getByText('Add the name you work under.')).toBeOnTheScreen();
    expect(screen.getByText('Choose at least one discipline.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Name you work under'), 'Amara Okafor');
    await fireEvent.press(
      screen.getByRole('radio', { name: 'Limited availability, Availability' }),
    );
    expect(store.get()).toMatchObject({ name: 'Amara Okafor', availability: 'limited' });
    expect(screen.queryByText('Add the name you work under.')).toBeNull();
  });

  it('several disciplines can be chosen; the first is primary and the primary can be changed', async () => {
    const store = createMemoryStudioStore({ ...emptyStudio(), name: 'Amara Okafor' });
    await render(<StudioProfileScreen store={store} />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Actor' }));
    expect(screen.queryByRole('radiogroup', { name: 'Primary discipline' })).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Vocalist' }));
    expect(screen.getByRole('radio', { name: 'Actor, Primary discipline' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Vocalist, Primary discipline' }));
    expect(screen.getByTestId('studio-status')).toHaveTextContent(
      'Vocalist is now your primary discipline.',
    );
    expect(store.get()).toMatchObject({
      disciplines: ['actor', 'vocalist'],
      primaryDiscipline: 'vocalist',
    });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Vocalist' }));
    expect(store.get().primaryDiscipline).toBe('actor');
  });

  it('at the limit, other disciplines are disabled until one is removed', async () => {
    const store = createMemoryStudioStore({
      ...emptyStudio(),
      disciplines: ['actor', 'dancer', 'vocalist', 'composer', 'director', 'editor'],
      primaryDiscipline: 'actor',
    });
    await render(<StudioProfileScreen store={store} />);
    expect(screen.getByRole('checkbox', { name: 'Gaffer' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Gaffer' }));
    expect(store.get().disciplines).toHaveLength(6);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Dancer' }));
    expect(screen.getByRole('checkbox', { name: 'Gaffer' })).toBeEnabled();
  });

  it('skills are added, refused when duplicated, and removable', async () => {
    const store = createMemoryStudioStore({ ...emptyStudio(), skills: ['Editing'] });
    await render(<StudioProfileScreen store={store} />);
    await fireEvent.changeText(screen.getByLabelText('Skills'), ' Stage combat ');
    await fireEvent.press(screen.getByRole('button', { name: 'Add skill' }));
    expect(screen.getByTestId('studio-status')).toHaveTextContent('Stage combat added.');
    await fireEvent.changeText(screen.getByLabelText('Skills'), 'editing');
    await fireEvent.press(screen.getByRole('button', { name: 'Add skill' }));
    expect(screen.getByText('"editing" is already on your list.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Editing' }));
    expect(store.get().skills).toEqual(['Stage combat']);
  });
});

describe('StudioCreditsScreen', () => {
  it('explains the empty list, then adds a credit', async () => {
    const store = createMemoryStudioStore();
    await render(<StudioCreditsScreen store={store} currentYear={2026} />);
    expect(screen.getByText(/No credits yet/)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Production title'), 'Salt Road');
    await fireEvent.changeText(screen.getByLabelText('Your role'), 'Writer');
    await fireEvent.changeText(screen.getByLabelText('Year'), '2027');
    await fireEvent.press(screen.getByRole('button', { name: 'Add credit' }));
    expect(screen.getByTestId('studio-status')).toHaveTextContent('Salt Road added.');
    expect(screen.getByLabelText('Salt Road, Writer, 2027')).toBeOnTheScreen();
    expect(screen.getByLabelText('Production title')).toHaveProp('value', '');
    expect(store.get().credits).toEqual([
      { id: 'credit-1', title: 'Salt Road', role: 'Writer', year: 2027, format: '' },
    ]);
  });

  it('a credit with problems is not added, and every problem is announced', async () => {
    const store = createMemoryStudioStore();
    await render(<StudioCreditsScreen store={store} currentYear={2026} />);
    await fireEvent.changeText(screen.getByLabelText('Year'), '2040');
    await fireEvent.press(screen.getByRole('button', { name: 'Add credit' }));
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      '3 things need attention. Add the title of the production. Add your role on it. Enter a year between 1900 and 2028.',
    );
    expect(store.get().credits).toEqual([]);
  });

  it('removes a credit by name', async () => {
    const store = createMemoryStudioStore(sample);
    await render(<StudioCreditsScreen store={store} currentYear={2026} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Small Hours' }));
    expect(store.get().credits.map((credit) => credit.id)).toEqual(['credit-2']);
  });
});

describe('StudioItemsScreen: portfolio', () => {
  it('says files cannot be uploaded yet, and starts every new item as Only me', async () => {
    await render(<StudioItemsScreen mode="portfolio" store={createMemoryStudioStore()} />);
    expect(screen.getByText(/Files cannot be uploaded yet/)).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Only me, Who can see it' })).toBeChecked();
    expect(screen.getByText('Nobody else can see this.')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Public, Who can see it' })).not.toBeChecked();
  });

  it('an item needs the rights confirmation, and is private unless the member chooses otherwise', async () => {
    const store = createMemoryStudioStore();
    await render(<StudioItemsScreen mode="portfolio" store={store} />);
    await fireEvent.changeText(screen.getByLabelText('Title'), 'Showreel');
    await fireEvent.changeText(screen.getByLabelText('What it shows'), 'Two scenes');
    await fireEvent.press(screen.getByRole('radio', { name: 'Reel or video, Type' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add item' }));
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      'One thing needs attention. Confirm that this is yours to show.',
    );
    expect(store.get().portfolio).toEqual([]);
    await fireEvent.press(screen.getByRole('checkbox', { name: /I made this/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add item' }));
    expect(screen.getByTestId('studio-status')).toHaveTextContent('Showreel added as Only me.');
    expect(store.get().portfolio).toEqual([
      {
        id: 'item-1',
        title: 'Showreel',
        kind: 'video',
        description: 'Two scenes',
        visibility: 'private',
      },
    ]);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('checkbox', { name: /I made this/ })).not.toBeChecked();
  });

  it('visibility can be changed per item, and an item can be removed', async () => {
    const store = createMemoryStudioStore(sample);
    await render(<StudioItemsScreen mode="portfolio" store={store} />);
    const headshot = within(screen.getByTestId('entry-item-3'));
    expect(
      headshot.getByLabelText('Studio headshot, Headshot or image, visible to: Only me'),
    ).toBeOnTheScreen();
    await fireEvent.press(headshot.getByRole('button', { name: 'Only me: change' }));
    await fireEvent.press(
      screen.getByRole('radio', { name: 'Members, Who can see Studio headshot' }),
    );
    expect(screen.getByTestId('studio-status')).toHaveTextContent(
      'Studio headshot is now Members.',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Table read' }));
    expect(store.get().portfolio.map((item) => [item.id, item.visibility])).toEqual([
      ['item-1', 'public'],
      ['item-3', 'members'],
    ]);
    expect(store.get().works).toEqual(sample.works);
  });
});

describe('StudioItemsScreen: editing', () => {
  it('an item can be edited in place, with the rights confirmed again, or the edit cancelled', async () => {
    const store = createMemoryStudioStore(sample);
    await render(<StudioItemsScreen mode="portfolio" store={store} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Table read' }));
    expect(screen.getByRole('header', { name: 'Edit Table read' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Title')).toHaveProp('value', 'Table read');
    await fireEvent.changeText(screen.getByLabelText('Title'), 'Table read, act one');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.get().portfolio[1]!.title).toBe('Table read');
    await fireEvent.press(screen.getByRole('checkbox', { name: /I made this/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByTestId('studio-status')).toHaveTextContent('Table read, act one updated.');
    expect(store.get().portfolio.map((item) => [item.id, item.title])).toEqual([
      ['item-1', 'Writing sample'],
      ['item-2', 'Table read, act one'],
      ['item-3', 'Studio headshot'],
    ]);
    expect(screen.getByRole('header', { name: 'Add a portfolio item' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Edit Writing sample' }));
    await fireEvent.changeText(screen.getByLabelText('Title'), 'Changed');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.get().portfolio[0]!.title).toBe('Writing sample');
    expect(screen.getByLabelText('Title')).toHaveProp('value', '');
  });
});

describe('StudioItemsScreen: written works', () => {
  it('states that ownership stays with the member, and never offers Public', async () => {
    await render(<StudioItemsScreen mode="works" store={createMemoryStudioStore(sample)} />);
    expect(
      screen.getByText(/Your work stays yours\. Listing it here does not transfer copyright/),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Public, Who can see it' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'On request: change' }));
    expect(screen.getByRole('radio', { name: 'Members, Who can see Salt Road' })).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Public, Who can see Salt Road' })).toBeNull();
  });

  it('a work needs a title and the rights confirmation; the logline is optional', async () => {
    const store = createMemoryStudioStore();
    await render(<StudioItemsScreen mode="works" store={store} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add work' }));
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      '2 things need attention. Give this work a title. Confirm that this work is yours to share.',
    );
    await fireEvent.changeText(screen.getByLabelText('Title'), 'The Crossing');
    await fireEvent.press(screen.getByRole('radio', { name: 'Treatment, Type' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'On request, Who can see it' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /I wrote or made this work/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add work' }));
    expect(store.get().works).toEqual([
      {
        id: 'work-1',
        title: 'The Crossing',
        kind: 'treatment',
        logline: '',
        visibility: 'on_request',
      },
    ]);
  });
});

describe('ProfileScreen', () => {
  it('with no studio, leads into Creator Studio', async () => {
    await render(<ProfileScreen store={createMemoryStudioStore()} developerTools={false} />);
    expect(
      screen.getByRole('header', { name: 'You have not started your profile' }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open Creator Studio' }));
    expect(mockPush).toHaveBeenCalledWith('/studio');
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
  });

  it('with a studio that is not ready, says what is missing', async () => {
    const store = createMemoryStudioStore({ ...emptyStudio(), about: 'Hello there.' });
    await render(<ProfileScreen store={store} developerTools={false} />);
    expect(screen.getByText('Add the name you work under.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Finish your profile' }));
    expect(mockPush).toHaveBeenCalledWith('/studio/profile');
  });

  it('shows only what a visitor would receive: public items, a count of restricted ones, no works', async () => {
    await render(<ProfileScreen store={createMemoryStudioStore(sample)} developerTools={false} />);
    expect(
      screen.getByText(
        /Preview: this is what a visitor would see\. Lena Park is fictional\. It is a draft in this app and is\s+not published\./,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Lena Park' })).toBeOnTheScreen();
    expect(screen.getByText('Screenwriter · primary')).toBeOnTheScreen();
    expect(screen.getByLabelText('Writing sample. Ten pages')).toBeOnTheScreen();
    expect(
      screen.getByText(/1 more item is shared with members only or on request/),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Table read/)).toBeNull();
    expect(screen.queryByText(/Studio headshot/)).toBeNull();
    expect(screen.queryByText(/ferry worker/)).toBeNull();
    expect(
      screen.getByText(
        /1 portfolio item is set to Only me and not mentioned to visitors\. Written works never appear/,
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Edit in Creator Studio' }));
    expect(mockPush).toHaveBeenCalledWith('/studio');
  });

  it('follows the studio as it changes', async () => {
    const store = createMemoryStudioStore();
    await render(<ProfileScreen store={store} developerTools={false} />);
    expect(
      screen.getByRole('header', { name: 'You have not started your profile' }),
    ).toBeOnTheScreen();
    await act(async () => {
      store.set({
        ...emptyStudio(),
        name: 'Sam Reyes',
        disciplines: ['gaffer'],
        primaryDiscipline: 'gaffer',
      });
    });
    await waitFor(() =>
      expect(screen.getByRole('header', { name: 'Sam Reyes' })).toBeOnTheScreen(),
    );
    expect(screen.getByText('Gaffer · primary')).toBeOnTheScreen();
    expect(screen.queryByText(/fictional/)).toBeNull();
  });
});
