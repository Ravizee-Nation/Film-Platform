import type { AdminModule } from '@film/domain';

/** What each module will do, shown on its page until it is built. */
export const moduleSummaries: Record<AdminModule['key'], string> = {
  overview: 'Queue sizes and waiting times across the agency.',
  people: 'Find a member, see their account status and history, and apply or lift restrictions.',
  profiles: 'Review professional profiles that were flagged or need a manual check.',
  verification:
    'Verify studios, casting companies, agencies and other organizations before they can publish.',
  seats: 'See each partner organization’s seats and plan, and correct seat assignments.',
  listings: 'Approve or reject opportunities before they go live, with the reason recorded.',
  submissions:
    'Oversee creative submissions within their access permissions, without opening restricted work.',
  reports:
    'Work the queue of reported posts, profiles, messages and listings, and record each action.',
  ip: 'Handle copyright and other rights complaints, counter-notices and disputes.',
  appeals:
    'Decide appeals against staff decisions. The person who made the decision cannot decide its appeal.',
  partner_status:
    'Review requests for partner status from investors, sponsors and strategic partners.',
  news: 'Write and publish agency announcements and industry news to the Home feed.',
  support: 'Track support requests and incidents through to resolution.',
  security: 'Every staff action and every refused admin request, with who, what, when and why.',
  insights: 'Aggregated activity and growth figures. No personal records.',
  system: 'Service status, error rates and background jobs.',
  staff: 'Grant and remove staff roles. Agency owner only.',
  settings: 'Platform-wide configuration. Agency owner only.',
};

/** Modules that have a working screen in this build. */
export const builtModules: readonly AdminModule['key'][] = [
  'overview',
  'people',
  'profiles',
  'verification',
  'seats',
  'listings',
  'submissions',
  'reports',
  'ip',
  'appeals',
  'partner_status',
  'news',
  'support',
  'security',
  'insights',
  'system',
  'staff',
  'settings',
];
