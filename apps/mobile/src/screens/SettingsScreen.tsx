import { Card, DemoNotice, ListRow, Screen } from '../components';

export type SettingsDestination = 'account' | 'privacy' | 'notifications' | 'help';

/** The settings hub. Each row opens one area; nothing here changes an account. */
export function SettingsScreen({ onOpen }: { onOpen: (destination: SettingsDestination) => void }) {
  return (
    <Screen testID="settings">
      <DemoNotice text="Accounts are not open yet. Choices you make here are kept in this app only while it stays open, and take effect when you have an account." />
      <Card>
        <ListRow
          label="Account and security"
          detail="How you sign in and where you are signed in"
          onPress={() => onOpen('account')}
        />
        <ListRow
          label="Privacy"
          detail="Who can find you and who can message you"
          onPress={() => onOpen('privacy')}
        />
        <ListRow
          label="Notifications"
          detail="Which notices you want"
          onPress={() => onOpen('notifications')}
        />
        <ListRow
          label="Help, your data and policies"
          detail="Common questions and what the platform will publish"
          onPress={() => onOpen('help')}
        />
      </Card>
      <Card>
        <ListRow label="Appearance" detail="Matches your device" />
        <ListRow label="Language" detail="English" />
      </Card>
    </Screen>
  );
}
