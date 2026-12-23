// SYNTHETIC DEMONSTRATION CONTENT. One fictional member's account overview. No real
// account, address, device or sign-in exists behind it. Served only when DEMO_CONTENT
// is on (never in production).
import { emailHint, type AccountOverview } from '@film/domain';
import { DEMO_VIEWER } from './messaging';

const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

export function demoAccount(now: Date): AccountOverview {
  return {
    viewer: DEMO_VIEWER,
    emailHint: emailHint('lena.park@example.test'),
    emailVerified: true,
    memberSince: ago(now, 24 * 210),
    methods: [{ kind: 'password', addedAt: ago(now, 24 * 210) }],
    twoStep: false,
    sessions: [
      {
        id: 'ses-web',
        device: 'Chrome on Mac · website',
        place: 'Glasgow',
        signedInAt: ago(now, 30),
        lastActiveAt: ago(now, 0),
        current: true,
      },
      {
        id: 'ses-phone',
        device: 'iPhone · Film Platform app',
        place: 'Glasgow',
        signedInAt: ago(now, 24 * 12),
        lastActiveAt: ago(now, 5),
        current: false,
      },
      {
        id: 'ses-old',
        device: 'Firefox on Windows · website',
        place: 'Edinburgh',
        signedInAt: ago(now, 24 * 40),
        lastActiveAt: ago(now, 24 * 26),
        current: false,
      },
    ],
    demo: true,
  };
}
