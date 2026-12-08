import Ionicons from '@expo/vector-icons/Ionicons';
import { appSections, colors, type AppSection, type ColorScheme } from '@film/ui';
import { createElement } from 'react';
import type { ColorValue } from 'react-native';
import { sectionIcons } from './sections';

/**
 * Header options shared by every stack screen and every tab.
 *
 * Why an explicit, opaque header: on iOS 26 (Liquid Glass), expo-router treats a
 * header with no background as a transparent system bar. A transparent header is
 * translucent, so react-native-screens lays content out underneath it with no top
 * inset, and the title colour is left to the system. Giving the header a solid
 * background makes it non-translucent; react-native-screens then insets the content
 * below it with its own SafeAreaView. Android headers are already opaque, so no
 * extra padding is added there.
 */
export function stackScreenOptions(scheme: ColorScheme) {
  const palette = colors[scheme];
  return {
    headerTransparent: false,
    headerStyle: { backgroundColor: palette.surface },
    headerTintColor: palette.text,
    headerTitleStyle: { color: palette.text },
    contentStyle: { backgroundColor: palette.background },
  };
}

/** Tab bar options: the same opaque header, plus a themed tab bar. */
export function tabScreenOptions(scheme: ColorScheme) {
  const palette = colors[scheme];
  const { contentStyle, ...header } = stackScreenOptions(scheme);
  return {
    ...header,
    sceneStyle: contentStyle,
    tabBarActiveTintColor: palette.accent,
    tabBarInactiveTintColor: palette.textMuted,
    tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.border },
  };
}

/** Expo Router route name for a section (Discover is the index route). */
export function tabRouteName(section: AppSection): string {
  return section.key === 'discover' ? 'index' : section.key;
}

/** Per-tab options: title, accessible label and icon from the shared sections. */
export function tabOptions(section: AppSection) {
  const icons = sectionIcons[section.key];
  return {
    title: section.label,
    tabBarAccessibilityLabel: `${section.label} tab`,
    tabBarIcon: ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) =>
      createElement(Ionicons, {
        name: focused ? icons.selected : icons.idle,
        color: color as string,
        size,
      }),
  };
}

export const tabSections = appSections;
