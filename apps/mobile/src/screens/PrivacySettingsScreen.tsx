import { discoverabilityLevels, messagePermissionLevels, privacySummary } from '@film/domain';
import { Card, CheckRow, ChoiceField, DemoNotice, Heading, Screen, Text } from '../components';
import { sessionPrivacy, usePrivacy, type PrivacyStore } from '../settings';

/** Privacy choices. Recorded in the app; nothing enforces them until accounts exist. */
export function PrivacySettingsScreen({ store = sessionPrivacy }: { store?: PrivacyStore }) {
  const { prefs, change } = usePrivacy(store);
  const found = discoverabilityLevels.find((level) => level.key === prefs.discoverable)!;
  const reach = messagePermissionLevels.find((level) => level.key === prefs.messages)!;
  return (
    <Screen testID="privacy-settings" form>
      <DemoNotice text="These choices are kept in this app only while it stays open, and are not enforced yet: there are no member profiles to hide and no messages to stop." />
      <Text testID="privacy-summary" style={{ fontWeight: '600' }}>
        {privacySummary(prefs)}
      </Text>
      <Card>
        <ChoiceField
          label="Who can find your profile"
          help={found.description}
          options={discoverabilityLevels}
          value={prefs.discoverable}
          onChange={(value) => change({ ...prefs, discoverable: value })}
        />
        <ChoiceField
          label="Who can start a conversation with you"
          help={reach.description}
          options={messagePermissionLevels}
          value={prefs.messages}
          onChange={(value) => change({ ...prefs, messages: value })}
        />
      </Card>
      <Card>
        <Heading level="heading">What your profile shows</Heading>
        <CheckRow
          label="Show whether I am available for work"
          checked={prefs.showAvailability}
          onChange={(value) => change({ ...prefs, showAvailability: value })}
        />
        <CheckRow
          label="Show my city"
          checked={prefs.showLocation}
          onChange={(value) => change({ ...prefs, showLocation: value })}
        />
      </Card>
      <Card>
        <Heading level="heading">Blocked people</Heading>
        <Text muted>You have not blocked anyone.</Text>
        <Text variant="small" muted>
          Blocking opens with member accounts. A blocked person cannot message you, see your profile
          or find you in search, and is not told.
        </Text>
      </Card>
    </Screen>
  );
}
