// App shell: tab navigation, section screens and design-system components.
import { appSections, colors, contrastRatio } from '@film/ui';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { appVariant, showDeveloperTools } from '../app-info';
import { Button, ListRow } from '../components';
import { tabOptions, tabRouteName, tabScreenOptions } from '../navigation';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SectionScreen } from '../screens/SectionScreen';

const mockPush = jest.fn();
const mockTabScreens: { name: string; options: { title: string } }[] = [];
jest.mock('expo-router', () => {
  const Tabs = ({ children }: { children: unknown }) => children;
  Tabs.Screen = (props: { name: string; options: { title: string } }) => {
    mockTabScreens.push(props);
    return null;
  };
  return { Tabs, useRouter: () => ({ push: mockPush }) };
});

describe('tab navigation', () => {
  it('has the five sections as tabs, in order, with Home as the index route', async () => {
    mockTabScreens.length = 0;
    const { default: TabsLayout } = jest.requireActual('../../app/(tabs)/_layout');
    await render(<TabsLayout />);
    expect(mockTabScreens.map((tab) => [tab.name, tab.options.title])).toEqual([
      ['index', 'Home'],
      ['discover', 'Discover'],
      ['opportunities', 'Opportunities'],
      ['messages', 'Messages'],
      ['profile', 'Profile'],
    ]);
  });

  it.each(appSections.map((section) => [section.label, section] as const))(
    '%s tab has an accessible label and an icon that fills when selected',
    async (_label, section) => {
      const options = tabOptions(section);
      expect(options.tabBarAccessibilityLabel).toBe(`${section.label} tab`);
      const idle = options.tabBarIcon({ color: '#000000', size: 24, focused: false });
      const selected = options.tabBarIcon({ color: '#000000', size: 24, focused: true });
      expect(idle.props.name).toMatch(/-outline$/);
      expect(selected.props.name).not.toMatch(/-outline$/);
      expect(tabRouteName(section)).toBe(section.key === 'home' ? 'index' : section.key);
    },
  );

  it.each(['light', 'dark'] as const)(
    '%s tab bar: opaque header, readable selected and idle tabs',
    (scheme) => {
      const options = tabScreenOptions(scheme);
      const bar = options.tabBarStyle.backgroundColor;
      expect(options.headerTransparent).toBe(false);
      expect(contrastRatio(options.tabBarActiveTintColor, bar)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(options.tabBarInactiveTintColor, bar)).toBeGreaterThanOrEqual(4.5);
      expect(options.sceneStyle.backgroundColor).toBe(colors[scheme].background);
    },
  );
});

describe('section screens', () => {
  it.each(
    appSections
      .filter((section) => section.key !== 'home')
      .map((section) => [section.label, section] as const),
  )('%s shows its summary and an empty state with a heading', async (_label, section) => {
    await render(<SectionScreen section={section.key} />);
    expect(screen.getByText(section.summary)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: section.empty.title })).toBeOnTheScreen();
    expect(screen.getByText(section.empty.body)).toBeOnTheScreen();
  });
});

describe('profile and developer tools', () => {
  beforeEach(() => mockPush.mockClear());

  it('development builds show Developer tools, which opens the API status screen', async () => {
    await render(<ProfileScreen developerTools />);
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: /Developer tools/ }));
    expect(mockPush).toHaveBeenCalledWith('/dev/status');
  });

  it('staging and production builds hide Developer tools', async () => {
    await render(<ProfileScreen developerTools={false} />);
    expect(screen.queryByRole('link', { name: /Developer tools/ })).toBeNull();
    expect(screen.getByLabelText('Appearance, Matches your device')).toBeOnTheScreen();
  });

  it('only the development variant enables developer tools', () => {
    expect(showDeveloperTools('development')).toBe(true);
    expect(showDeveloperTools('staging')).toBe(false);
    expect(showDeveloperTools('production')).toBe(false);
    expect(appVariant({ appVariant: 'production' })).toBe('production');
    expect(appVariant({ appVariant: 'unknown' })).toBe('development');
    expect(appVariant(undefined)).toBe('development');
  });
});

describe('components', () => {
  it('Button is an accessible button that reports presses and disabled state', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await render(<Button label="Send" onPress={onPress} disabled />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('ListRow without an action is a single labelled element, not a link', async () => {
    await render(<ListRow label="App version" detail="0.1.0" />);
    expect(screen.getByLabelText('App version, 0.1.0')).toBeOnTheScreen();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
