import { z } from 'zod';

/**
 * A member's own account settings: how they sign in, where they are signed in, and
 * their privacy choices. The account overview is built by the server for the
 * signed-in member only. Privacy choices are re-validated and enforced by the server;
 * these rules are for guidance, never for security.
 */

export const signInMethodKinds = ['password', 'apple', 'google'] as const;
export const signInMethodLabels: Record<(typeof signInMethodKinds)[number], string> = {
  password: 'Email and password',
  apple: 'Sign in with Apple',
  google: 'Sign in with Google',
};

export const accountOverviewSchema = z
  .object({
    viewer: z.object({ name: z.string(), profileId: z.string() }),
    /** Partly hidden, e.g. "l•••@example.test". The full address is never sent to a list screen. */
    emailHint: z.string(),
    emailVerified: z.boolean(),
    memberSince: z.iso.datetime(),
    methods: z.array(z.object({ kind: z.enum(signInMethodKinds), addedAt: z.iso.datetime() })),
    /** Whether a second step is asked at sign-in. */
    twoStep: z.boolean(),
    sessions: z.array(
      z.object({
        id: z.string(),
        /** A plain description, e.g. "iPhone · Film Platform app". */
        device: z.string(),
        /** City level at most, from the network; may be empty. */
        place: z.string(),
        signedInAt: z.iso.datetime(),
        lastActiveAt: z.iso.datetime(),
        current: z.boolean(),
      }),
    ),
    demo: z.boolean(),
  })
  .meta({ id: 'AccountOverview' });
export type AccountOverview = z.infer<typeof accountOverviewSchema>;

/** "l•••@example.test": the first letter and the domain. */
export function emailHint(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  return `${local.slice(0, 1)}•••@${domain}`;
}

/** Other places the member is signed in, most recently active first. */
export function otherSessions(sessions: AccountOverview['sessions']): AccountOverview['sessions'] {
  return sessions
    .filter((session) => !session.current)
    .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
}

export const discoverabilityLevels = [
  {
    key: 'everyone',
    label: 'Anyone',
    description: 'Your profile can be found by anyone, signed in or not.',
  },
  {
    key: 'members',
    label: 'Members only',
    description: 'Only signed-in members can find your profile.',
  },
  {
    key: 'nobody',
    label: 'Nobody',
    description: 'Your profile is left out of search. People you apply to can still see it.',
  },
] as const;
export const messagePermissionLevels = [
  {
    key: 'requests',
    label: 'Anyone, as a request',
    description: 'New people reach you as a request that you accept or decline.',
  },
  {
    key: 'connections',
    label: 'Connections and organizations I applied to',
    description: 'Nobody else can start a conversation with you.',
  },
  { key: 'nobody', label: 'Nobody', description: 'No new conversations. Existing ones stay open.' },
] as const;

export const privacyPrefsSchema = z.object({
  version: z.literal(1),
  discoverable: z.enum(['everyone', 'members', 'nobody']),
  messages: z.enum(['requests', 'connections', 'nobody']),
  showAvailability: z.boolean(),
  showLocation: z.boolean(),
});
export type PrivacyPrefs = z.infer<typeof privacyPrefsSchema>;

/** The starting point is the cautious one: members only, and new people arrive as requests. */
export function defaultPrivacyPrefs(): PrivacyPrefs {
  return {
    version: 1,
    discoverable: 'members',
    messages: 'requests',
    showAvailability: true,
    showLocation: true,
  };
}

/** Reads stored choices defensively: anything unexpected falls back to the defaults. */
export function parseStoredPrivacy(value: unknown): PrivacyPrefs {
  const parsed = privacyPrefsSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultPrivacyPrefs();
}

/** One sentence saying what the current choices mean together. */
export function privacySummary(prefs: PrivacyPrefs): string {
  const found = {
    everyone: 'Anyone can find your profile',
    members: 'Only members can find your profile',
    nobody: 'Your profile is left out of search',
  }[prefs.discoverable];
  const reach = {
    requests: 'new people reach you as a request',
    connections: 'only connections and organizations you applied to can message you',
    nobody: 'nobody can start a new conversation with you',
  }[prefs.messages];
  return `${found}, and ${reach}.`;
}

/** What the platform will let a member take away or erase. Shown before the controls exist. */
export const dataRights = [
  {
    key: 'export',
    title: 'Download your data',
    body: 'A copy of your profile, credits, portfolio details, works, applications and messages.',
  },
  {
    key: 'delete',
    title: 'Delete your account',
    body: 'Removes your profile and what you uploaded, and ends every share of your work. Some records must be kept for a period, such as moderation decisions; you will be told which before you confirm.',
  },
  {
    key: 'correct',
    title: 'Correct what is held about you',
    body: 'Edit it yourself in Creator Studio, or ask support to correct anything you cannot edit.',
  },
] as const;

export const helpTopics = [
  {
    key: 'account',
    title: 'Signing in and your account',
    body: 'Accounts are not open yet. When they are, you will register with your email and set a password from a link sent to you.',
  },
  {
    key: 'work',
    title: 'Your work and who can see it',
    body: 'Everything you add starts as Only me. You choose who can see each item, and written works are never public.',
  },
  {
    key: 'applying',
    title: 'Applying to opportunities',
    body: 'An organization can open only what you send with that application. You keep the copyright and ownership.',
  },
  {
    key: 'safety',
    title: 'Safety and reporting',
    body: 'Never pay to audition or apply. Reporting a listing, post, profile or message will be available on each of them.',
  },
] as const;

/**
 * The documents the platform must publish before accounts open. These are subject
 * headings only: none has been written, and no summary here is a legal term.
 */
export const platformPolicies = [
  {
    key: 'terms',
    title: 'Terms of service',
    covers:
      'Who may use the platform, what members and organizations agree to, and how accounts end.',
  },
  {
    key: 'privacy',
    title: 'Privacy policy',
    covers:
      'What is collected, why, how long it is kept, who it is shared with, and your rights over it.',
  },
  {
    key: 'guidelines',
    title: 'Community guidelines',
    covers:
      'What may be posted and sent, what is not allowed, and what happens when a rule is broken.',
  },
  {
    key: 'submissions',
    title: 'Submission and rights terms',
    covers:
      'That you keep the copyright in your work, and exactly what a recipient may and may not do with it.',
  },
  {
    key: 'copyright',
    title: 'Copyright complaints',
    covers:
      'How to report work used without permission, and how the person who posted it can respond.',
  },
  {
    key: 'listings',
    title: 'Listing rules for organizations',
    covers: 'What a casting call or job must state, including pay, and what listings are refused.',
  },
] as const;
