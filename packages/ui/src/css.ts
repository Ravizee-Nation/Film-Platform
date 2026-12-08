// CSS custom properties generated from the tokens, so the web app styles from the
// same source as mobile. Light by default; dark when the system prefers it.
import { colors, radii, spacing, type ColorScheme } from './tokens';

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function declarations(scheme: ColorScheme): string {
  return Object.entries(colors[scheme])
    .map(([name, value]) => `--color-${kebab(name)}: ${value};`)
    .join(' ');
}

export function cssVariables(): string {
  const scales = [
    ...Object.entries(spacing).map(([name, value]) => `--space-${name}: ${value}px;`),
    ...Object.entries(radii).map(([name, value]) => `--radius-${name}: ${value}px;`),
  ].join(' ');
  return [
    `:root { color-scheme: light dark; ${declarations('light')} ${scales} }`,
    `@media (prefers-color-scheme: dark) { :root { ${declarations('dark')} } }`,
  ].join('\n');
}
