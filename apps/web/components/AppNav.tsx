'use client';

import { appSections } from '@film/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SectionIcon } from './icons';

/** True when `pathname` is inside the section at `path` ("/" matches only itself). */
export function isCurrent(path: string, pathname: string): boolean {
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * The four sections. A top bar on wide screens and a bottom tab bar on phones
 * (CSS only), so the web app mirrors the mobile app's tabs.
 */
export function AppNav() {
  const pathname = usePathname() ?? '/';
  return (
    <nav aria-label="Main" className="app-nav">
      <ul>
        {appSections.map((section) => {
          // Creator Studio belongs to Profile, so its pages keep that tab selected.
          const current =
            isCurrent(section.path, pathname) ||
            (section.key === 'profile' && isCurrent('/studio', pathname));
          return (
            <li key={section.key}>
              <Link
                href={section.path}
                aria-current={current ? 'page' : undefined}
                className="app-nav__link"
              >
                <SectionIcon section={section.key} />
                <span>{section.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
