import type { PersonProfile } from '@film/contracts';
import { spacing } from '@film/ui';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, LoadingState, ProfileBody, Screen, StateMessage, Text } from '../components';
import { loadPersonProfile, type ProfileLoader } from '../directory';
import { usePalette } from '../theme';

type State =
  | { status: 'loading' }
  | { status: 'ready'; profile: PersonProfile }
  | { status: 'not_found' }
  | { status: 'unavailable' };

/** A public profile: public portfolio items only, with a count of restricted ones. */
export function PersonProfileScreen({
  id,
  load = loadPersonProfile,
  onBack,
}: {
  id: string;
  load?: ProfileLoader;
  onBack: () => void;
}) {
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });

  const fetchProfile = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await load(id);
    setState(
      result.ok
        ? { status: 'ready', profile: result.profile }
        : result.reason === 'not_found'
          ? { status: 'not_found' }
          : { status: 'unavailable' },
    );
  }, [id, load]);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading profile" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This profile isn't available"
          body="It may have been removed or made private."
          action={<Button variant="secondary" label="Back to Discover" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this profile"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void fetchProfile()} />}
        />
      </Screen>
    );
  }

  const person = state.profile;
  return (
    <Screen testID="person-profile">
      {person.synthetic ? (
        <View style={[styles.banner, { borderColor: palette.border }]}>
          <Text variant="small" muted>
            Demonstration profile. This person is fictional.
          </Text>
        </View>
      ) : null}
      <ProfileBody person={person} />

      <Text variant="small" muted>
        Connecting and messaging arrive with member accounts.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
});
