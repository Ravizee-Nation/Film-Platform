import { describe, expect, it } from 'vitest';
import {
  appSections,
  notificationsDestination,
  colors,
  contrastRatio,
  cssVariables,
  sectionByKey,
  typography,
  type ColorScheme,
  type ColorToken,
} from './index';

const AA_TEXT = 4.5;
const AA_NON_TEXT = 3;

/** Every foreground/background pair the apps actually use. */
const textPairs: [ColorToken, ColorToken][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['textMuted', 'background'],
  ['textMuted', 'surface'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['onAccent', 'accent'],
  ['success', 'background'],
  ['success', 'surface'],
  ['warning', 'background'],
  ['danger', 'background'],
  ['danger', 'surface'],
];

describe.each(['light', 'dark'] as ColorScheme[])('%s palette', (scheme) => {
  const palette = colors[scheme];

  it.each(textPairs)('%s on %s meets WCAG AA for text (4.5:1)', (fg, bg) => {
    expect(contrastRatio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(['background', 'surface'] as ColorToken[])(
    'the focus ring is visible on %s (3:1)',
    (bg) => {
      expect(contrastRatio(palette.focus, palette[bg])).toBeGreaterThanOrEqual(AA_NON_TEXT);
    },
  );

  it('defines the same tokens as the other scheme', () => {
    expect(Object.keys(palette).sort()).toEqual(Object.keys(colors.light).sort());
  });
});

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('rejects colours that are not #RRGGBB', () => {
    expect(() => contrastRatio('red', '#FFFFFF')).toThrow();
  });
});

describe('typography', () => {
  it('has no text smaller than 13 and body text of at least 16', () => {
    for (const style of Object.values(typography))
      expect(style.fontSize).toBeGreaterThanOrEqual(13);
    expect(typography.body.fontSize).toBeGreaterThanOrEqual(16);
  });
});

describe('app sections', () => {
  it('are the five tabs in order, Home first, with unique paths', () => {
    expect(appSections.map((section) => section.label)).toEqual([
      'Home',
      'Discover',
      'Opportunities',
      'Messages',
      'Profile',
    ]);
    expect(new Set(appSections.map((section) => section.path)).size).toBe(5);
    expect(appSections[0]).toMatchObject({ key: 'home', path: '/' });
    expect(notificationsDestination.path).toBe('/notifications');
  });

  it('can be looked up by key', () => {
    expect(sectionByKey('messages').path).toBe('/messages');
    expect(() => sectionByKey('nope' as never)).toThrow();
  });
});

describe('cssVariables', () => {
  it('emits every colour for light and dark, plus spacing and radii', () => {
    const css = cssVariables();
    expect(css).toContain(`--color-text-muted: ${colors.light.textMuted};`);
    expect(css).toContain(`--color-on-accent: ${colors.dark.onAccent};`);
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('--space-md: 16px;');
    expect(css).toContain('--radius-md: 8px;');
  });
});
