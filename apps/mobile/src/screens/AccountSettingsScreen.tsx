import { formatDate, otherSessions, signInMethodLabels } from '@film/domain';
import { spacing } from '@film/ui';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  LoadingState,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import { loadSampleAccount, type AccountLoader } from '../settings';

const day = (iso: string) => formatDate(iso.slice(0, 10));

/** How a member signs in and where they are signed in. Read-only until accounts exist. */
export function AccountSettingsScreen({ load = loadSampleAccount }: { load?: AccountLoader }) {
  const { state, reload } = useLoaded(load);
  if (state.status === 'loading') {
    return (
      <Screen testID="account-settings">
        <LoadingState label="Loading account" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="account-settings">
        <StateMessage
          title="You do not have an account yet"
          body="When accounts open, this screen shows how you sign in and where you are signed in."
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="account-settings">
        <StateMessage
          tone="error"
          title="We couldn't load this screen"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }
  const { account } = state.value;
  const here = account.sessions.find((session) => session.current);
  const others = otherSessions(account.sessions);
  return (
    <Screen testID="account-settings">
      <DemoNotice
        text={`Demonstration. ${account.viewer.name}, the address and the devices are fictional. This is not your account: you are not signed in and no account exists.`}
      />
      <Card>
        <Heading level="heading">How you sign in</Heading>
        <Text>
          {account.emailHint} · {account.emailVerified ? 'Confirmed' : 'Not confirmed'}
        </Text>
        <Text>{account.methods.map((method) => signInMethodLabels[method.kind]).join(', ')}</Text>
        <Text>Second step at sign-in: {account.twoStep ? 'On' : 'Off'}</Text>
        <Text variant="small" muted>
          Member since {day(account.memberSince)}. Changing your email or password, adding Apple or
          Google, and turning on a second step are not available yet.
        </Text>
      </Card>
      <Card>
        <Heading level="heading">Where you are signed in</Heading>
        {here ? (
          <Text>
            This device: {here.device}
            {here.place ? ` · near ${here.place}` : ''}
          </Text>
        ) : null}
        {others.length === 0 ? <Text muted>You are not signed in anywhere else.</Text> : null}
        {others.map((session) => (
          <View key={session.id} style={styles.row} testID={`session-${session.id}`}>
            <Text>{session.device}</Text>
            <Text variant="small" muted>
              {session.place ? `Near ${session.place} · ` : ''}Last active{' '}
              {day(session.lastActiveAt)}
            </Text>
          </View>
        ))}
        <Text variant="small" muted>
          Signing out of another device, or of all of them, is not available yet. Places are
          approximate.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { gap: spacing.xs, paddingVertical: spacing.xs } });
