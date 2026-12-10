// The app's five top-level sections, shared so web and mobile show the same names,
// order and placeholder copy. Each section is a Scaffold until its feature phase
// ships; `planned` records which roadmap phase brings it (not shown to users).

export interface AppSection {
  key: 'home' | 'discover' | 'opportunities' | 'messages' | 'profile';
  label: string;
  /** Web path; the mobile tab route uses the same name. */
  path: string;
  /** One sentence shown at the top of the section. */
  summary: string;
  /** Empty-state heading and text until the feature exists. */
  empty: { title: string; body: string };
  /** Roadmap phase that delivers the feature. */
  planned: string;
}

export const appSections: readonly AppSection[] = [
  {
    key: 'home',
    label: 'Home',
    path: '/',
    summary: 'Industry news, opportunities and updates from across the network.',
    empty: {
      title: 'Nothing here yet',
      body: 'News, casting calls, jobs and updates will appear here as they are published.',
    },
    planned: 'Phase 5: social graph, feed, safety (synthetic feed live now)',
  },
  {
    key: 'discover',
    label: 'Discover',
    path: '/discover',
    summary: 'Find filmmakers, crew and projects.',
    empty: {
      title: 'Browsing is coming soon',
      body: 'Soon you will be able to search for people by role, location and skills, and explore their work.',
    },
    planned: 'Phase 4: profiles, portfolio, media, talent search',
  },
  {
    key: 'opportunities',
    label: 'Opportunities',
    path: '/opportunities',
    summary: 'Casting calls, crew jobs and events.',
    empty: {
      title: 'No opportunities yet',
      body: 'Casting calls, crew jobs and events will appear here, with filters for role, location and dates.',
    },
    planned: 'Phase 7: communities, events, opportunities',
  },
  {
    key: 'messages',
    label: 'Messages',
    path: '/messages',
    summary: 'Conversations with collaborators.',
    empty: {
      title: 'No conversations yet',
      body: 'When messaging arrives, your conversations with collaborators will appear here.',
    },
    planned: 'Phase 6: messaging and push notifications',
  },
  {
    key: 'profile',
    label: 'Profile',
    path: '/profile',
    summary: 'Your profile, portfolio and settings.',
    empty: {
      title: 'Profiles are coming soon',
      body: 'You will be able to show your roles, credits, skills and portfolio here.',
    },
    planned: 'Phase 1 (accounts) and Phase 4 (profiles)',
  },
];

export function sectionByKey(key: AppSection['key']): AppSection {
  const found = appSections.find((section) => section.key === key);
  if (!found) throw new Error(`Unknown section ${key}`);
  return found;
}

/**
 * Destinations reached from the header rather than a tab (blueprint decision UX-2:
 * notifications are a bell in the header, not a sixth tab).
 */
export const notificationsDestination = {
  label: 'Notifications',
  path: '/notifications',
  summary: 'Updates on your applications, messages and connections.',
  empty: {
    title: 'No notifications yet',
    body: 'You will be told here when an application changes status, someone replies, or a saved search has new matches.',
  },
  planned: 'Phase 6: messaging and push notifications',
} as const;
