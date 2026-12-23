/**
 * A walkthrough of the sign-in screens, for review before accounts open. It is
 * descriptive only: no step collects an address or a password, and none of this is
 * an authentication system. The rules described are the ones proven on the isolated
 * authentication trial; they become real only when that work is approved and merged.
 */

export const authJourneys = ['register', 'sign-in'] as const;
export type AuthJourney = (typeof authJourneys)[number];

export interface AuthPreviewStep {
  /** The blueprint screen this step previews. */
  screen: string;
  title: string;
  /** What the person is asked for on this screen. Empty when nothing is asked. */
  asks: readonly { label: string; rule: string }[];
  /** The main action on the screen, as its button will read. */
  action: string;
  /** What happens after the action. */
  then: string;
  /** The protections this screen carries. */
  protections: readonly string[];
  /** Anything on this screen that is not verified or not decided. */
  open?: string;
}

const checkEmail = (purpose: string): AuthPreviewStep => ({
  screen: 'AUTH-02',
  title: 'Check your email',
  asks: [],
  action: 'Open the link in the email',
  then: `The link opens the screen where you ${purpose}.`,
  protections: [
    'The link works once and expires after 30 minutes.',
    'Asking again sends a new link; it does not reveal whether the address has an account.',
    'The email says what to do if you did not ask for it.',
    'There is a limit on how many of these emails one address can be sent.',
  ],
});

const setPassword = (after: string): AuthPreviewStep => ({
  screen: 'AUTH-03',
  title: 'Set your password',
  asks: [{ label: 'Password', rule: 'At least 10 characters. You can show it while typing.' }],
  action: 'Save password',
  then: after,
  protections: [
    'A password can be set only from a link sent to the address, so nobody can set one for an address they do not control.',
    'A link that was already used, or two uses at the same moment, are refused.',
    'Setting a password confirms the address at the same time.',
  ],
});

export const authPreview: Record<AuthJourney, readonly AuthPreviewStep[]> = {
  register: [
    {
      screen: 'AUTH-01',
      title: 'Create an account',
      asks: [{ label: 'Email address', rule: 'Nothing else. No password is asked for here.' }],
      action: 'Continue',
      then: 'You confirm your age and the terms.',
      protections: [
        'No password or session exists until the address is confirmed.',
        'Registering an address that already has an account changes nothing about that account.',
      ],
    },
    {
      screen: 'AUTH-07',
      title: 'Age and terms',
      asks: [
        { label: 'I am 18 or over', rule: 'Required. The platform is for adults at launch.' },
        {
          label: 'I accept the terms and the privacy policy',
          rule: 'Required. Both are linked in full.',
        },
      ],
      action: 'Send me a link',
      then: 'A link is sent to the address, and the next screen tells you to check your email.',
      protections: [
        'The answer is the same whether or not the address already has an account, so the screen cannot be used to find out who is a member.',
      ],
      open: 'The terms and the privacy policy have not been written. The minimum age is a default awaiting the owner’s decision.',
    },
    checkEmail('choose a password'),
    setPassword('You are signed in and taken to setup.'),
  ],
  'sign-in': [
    {
      screen: 'AUTH-04',
      title: 'Sign in',
      asks: [
        { label: 'Email address', rule: 'The address you registered with.' },
        { label: 'Password', rule: 'You can show it while typing.' },
      ],
      action: 'Sign in',
      then: 'You are signed in on this device until you sign out.',
      protections: [
        'A wrong address and a wrong password give the same message.',
        'Repeated attempts are slowed down, and the screen says so when that happens.',
        'Requests from another website are refused.',
      ],
    },
    {
      screen: 'AUTH-06',
      title: 'Continue with Apple or Google',
      asks: [],
      action: 'Continue with Apple · Continue with Google',
      then: 'Apple or Google confirms who you are, and you are signed in.',
      protections: [
        'An Apple or Google identity can belong to one account only.',
        'It is linked to an existing account only when the provider has confirmed the same address.',
      ],
      open: 'Not verified. The Apple and Google tests have not been run because the developer credentials do not exist yet.',
    },
    {
      screen: 'AUTH-05',
      title: 'Forgot password',
      asks: [{ label: 'Email address', rule: 'The address you registered with.' }],
      action: 'Send me a link',
      then: 'If the address has an account, a link is sent to it. The screen says the same either way.',
      protections: [
        'The screen never says whether an address has an account.',
        'There is a limit on how many of these emails one address can be sent.',
      ],
    },
    checkEmail('choose a new password'),
    setPassword('Every device is signed out, and you sign in again with the new password.'),
  ],
};

export const authJourneyTitles: Record<AuthJourney, string> = {
  register: 'Creating an account',
  'sign-in': 'Signing in and recovering access',
};

/** The step at a 1-based position, clamped to the journey. Anything unreadable is step 1. */
export function authPreviewStep(journey: AuthJourney, position: unknown) {
  const steps = authPreview[journey];
  const asked = Number.parseInt(String(position ?? '1'), 10);
  const index = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), steps.length) : 1;
  return {
    step: steps[index - 1]!,
    position: index,
    total: steps.length,
    previous: index > 1 ? index - 1 : null,
    next: index < steps.length ? index + 1 : null,
  };
}

/** What still stands between this preview and real sign-in. */
export const authOutstanding = [
  'The sign-in checks on a physical iPhone and Android phone.',
  'The Apple, Google and push-notification tests, which need developer accounts.',
  'An independent security review.',
  'An email provider, so links are actually delivered.',
  'The owner’s final approval of the authentication design.',
] as const;
