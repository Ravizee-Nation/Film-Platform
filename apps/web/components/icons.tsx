import type { AppSection } from '@film/ui';

// Simple 24×24 outline icons for the four sections (decorative: hidden from screen
// readers, the link text carries the meaning).
const paths: Record<AppSection['key'], string> = {
  home: 'M4 11l8-7l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1Z',
  discover: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Zm3.5 5.5l-2 5l-5 2l2-5Z',
  opportunities: 'M4 8h16v11H4Zm5 0V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h16',
  messages:
    'M4 5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm16 4v8a1 1 0 0 1-1 1h-1v3l-4-3h-3',
  profile:
    'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Zm0 4a3 3 0 1 0 0 6a3 3 0 0 0 0-6Zm-5.5 11a6.5 6.5 0 0 1 11 0',
};

export function SectionIcon({ section, size = 24 }: { section: AppSection['key']; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[section]} />
    </svg>
  );
}

export function BellIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4Zm4 4a2 2 0 0 0 4 0" />
    </svg>
  );
}
