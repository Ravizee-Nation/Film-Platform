import { dataRights, helpTopics, platformPolicies } from '@film/domain';
import { spacing } from '@film/ui';
import { StyleSheet, View } from 'react-native';
import { Card, DemoNotice, Heading, Pill, Screen, Text } from '../components';

const Entry = ({ title, body }: { title: string; body: string }) => (
  <View style={styles.entry}>
    <Text style={styles.strong}>{title}</Text>
    <Text muted>{body}</Text>
  </View>
);

/** Help, what happens to your data, and the policies that will be published. Read-only. */
export function HelpScreen() {
  return (
    <Screen testID="help">
      <DemoNotice text="There is no support team to contact yet, so this screen has no contact form and collects nothing." />
      <Card>
        <Heading level="heading">Common questions</Heading>
        {helpTopics.map((topic) => (
          <Entry key={topic.key} title={topic.title} body={topic.body} />
        ))}
      </Card>
      <Card>
        <Heading level="heading">Your data</Heading>
        <Text>
          What you enter in this app is kept only while the app is open. Closing the app clears it.
          None of it is sent to the platform.
        </Text>
        <Text variant="small" muted>
          When you have an account you will be able to:
        </Text>
        {dataRights.map((right) => (
          <Entry key={right.key} title={right.title} body={right.body} />
        ))}
      </Card>
      <Card>
        <Heading level="heading">Policies</Heading>
        <Text variant="small" muted>
          None of these has been written or approved yet. They are not legal terms and nobody has
          agreed to them.
        </Text>
        {platformPolicies.map((policy) => (
          <View key={policy.key} style={styles.entry} testID={`policy-${policy.key}`}>
            <Text style={styles.strong}>{policy.title}</Text>
            <Text muted>{policy.covers}</Text>
            <Pill label="Not yet written" />
          </View>
        ))}
      </Card>
      <Card>
        <Text variant="small" muted>
          If you are in danger or a crime is in progress, contact your local emergency services. The
          platform is not an emergency service.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  entry: { gap: spacing.xs, paddingVertical: spacing.xs, alignItems: 'flex-start' },
  strong: { fontWeight: '600' },
});
