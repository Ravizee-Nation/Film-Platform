import { notificationOptions } from '@film/domain';
import { Card, CheckRow, DemoNotice, Heading, Screen, Text } from '../components';
import { sessionOnboarding, useOnboarding, type OnboardingStore } from '../onboarding';

/**
 * The same choices made during setup. Nothing is delivered yet, so these record a
 * preference and do nothing else.
 */
export function NotificationSettingsScreen({
  store = sessionOnboarding,
}: {
  store?: OnboardingStore;
}) {
  const { answers, change } = useOnboarding(store);
  return (
    <Screen testID="notification-settings">
      <DemoNotice text="Notifications are not switched on, so nothing is sent whatever you choose. Your choices are kept in this app only while it stays open." />
      <Card>
        <Heading level="heading">Tell me about</Heading>
        {notificationOptions.map((option) => (
          <CheckRow
            key={option.key}
            label={option.label}
            checked={answers.notifications[option.key]}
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
        ))}
      </Card>
      <Card>
        <Heading level="heading">Always sent</Heading>
        <Text muted>
          Account and security notices, such as a new sign-in or a changed password, cannot be
          switched off.
        </Text>
      </Card>
    </Screen>
  );
}
