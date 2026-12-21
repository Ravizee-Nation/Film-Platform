import { appSections } from '@film/ui';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppNav, isCurrent } from './AppNav';

const pathname = vi.hoisted(() => ({ value: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

describe('AppNav', () => {
  it('is a labelled navigation landmark with the five sections in order, Home first', () => {
    render(<AppNav />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(appSections.map((s) => s.label));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(appSections.map((s) => s.path));
  });

  it.each(appSections.map((section) => [section.label, section.path] as const))(
    'marks %s as the current page only on its own path',
    (label, path) => {
      pathname.value = path;
      render(<AppNav />);
      const current = screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page');
      expect(current.map((link) => link.textContent)).toEqual([label]);
    },
  );

  it('keeps icons out of the accessible name', () => {
    pathname.value = '/';
    render(<AppNav />);
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    for (const svg of document.querySelectorAll('svg'))
      expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('treats nested paths as part of their section; "/" matches only itself', () => {
    expect(isCurrent('/messages', '/messages/thread-1')).toBe(true);
    expect(isCurrent('/messages', '/messagesx')).toBe(false);
    expect(isCurrent('/', '/profile')).toBe(false);
    expect(isCurrent('/', '/')).toBe(true);
  });

  it('keeps Profile selected inside Creator Studio', () => {
    pathname.value = '/studio/portfolio';
    render(<AppNav />);
    const current = screen.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'));
    expect(current.map((link) => link.textContent)).toEqual(['Profile']);
  });
});
