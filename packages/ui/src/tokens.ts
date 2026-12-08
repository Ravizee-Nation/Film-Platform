// Design tokens. Every colour pair the apps use for text is checked against WCAG AA
// (4.5:1) in tokens.test.ts; focus rings and borders that carry meaning against 3:1.

export const colors = {
  light: {
    /** Page background. */
    background: '#FFFFFF',
    /** Cards, headers, tab bars. */
    surface: '#F5F5F4',
    text: '#1C1917',
    textMuted: '#57534E',
    /** Decorative dividers only (not used to convey meaning). */
    border: '#D6D3D1',
    /** Interactive elements: links, primary buttons, the selected tab. */
    accent: '#1D4ED8',
    /** Text and icons on an accent background. */
    onAccent: '#FFFFFF',
    /** Keyboard focus ring. */
    focus: '#1D4ED8',
    success: '#15803D',
    warning: '#A16207',
    danger: '#B91C1C',
  },
  dark: {
    background: '#0C0A09',
    surface: '#1C1917',
    text: '#FAFAF9',
    textMuted: '#A8A29E',
    border: '#44403C',
    accent: '#60A5FA',
    onAccent: '#0C0A09',
    focus: '#93C5FD',
    success: '#4ADE80',
    warning: '#FACC15',
    danger: '#F87171',
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)['light'];
export type Palette = { readonly [K in ColorToken]: string };

/** 4-point spacing scale. */
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radii = { sm: 6, md: 8, lg: 12, pill: 999 } as const;

/**
 * Type scale. Sizes are points on mobile and CSS pixels on web. Nothing is smaller
 * than 13, and body text is 16 so it stays readable at default zoom.
 */
export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 13, lineHeight: 18 },
} as const;

/** Minimum touch target in points (iOS 44pt; Android 48dp; the larger applies). */
export const minTouchTarget = 48;

/** Width at which web switches from the bottom tab bar to the top navigation. */
export const wideLayoutMinWidth = 768;
