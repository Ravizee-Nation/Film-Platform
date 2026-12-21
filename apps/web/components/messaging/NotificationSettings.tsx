'use client';

import { notificationOptions } from '@film/domain';
import type { OnboardingStorage } from '../../lib/onboarding-storage';
import { useOnboarding } from '../onboarding/useOnboarding';
import { LoadingState } from '../StateViews';

/**
 * The same choices made during setup, kept on this device. Nothing is delivered
 * yet, so these record a preference and do nothing else.
 */
export function NotificationSettings({ storage }: { storage?: OnboardingStorage }) {
  const { draft, loaded, change } = useOnboarding(storage);
  if (!loaded) return <LoadingState label="Opening notification settings" count={1} />;
  return (
    <form className="stack" noValidate onSubmit={(event) => event.preventDefault()}>
      <p className="banner" role="note">
        Notifications are not switched on, so nothing is sent whatever you choose. Your choices are
        kept on this device for when they are.
      </p>
      <fieldset className="card choice">
        <legend>Tell me about</legend>
        {notificationOptions.map((option) => (
          <label key={option.key} className="check">
            <input
              type="checkbox"
              checked={draft.notifications[option.key]}
              onChange={() =>
                change((current) => ({
                  ...current,
                  notifications: {
                    ...current.notifications,
                    [option.key]: !current.notifications[option.key],
                  },
                }))
              }
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>
      <section className="card stack stack--tight" aria-labelledby="always-h">
        <h2 id="always-h">Always sent</h2>
        <p className="muted">
          Account and security notices, such as a new sign-in or a changed password, cannot be
          switched off.
        </p>
      </section>
      <p role="status" className="muted small">
        Changes are saved on this device as you make them.
      </p>
    </form>
  );
}
