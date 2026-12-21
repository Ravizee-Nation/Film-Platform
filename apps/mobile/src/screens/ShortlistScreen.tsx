import { formatRelativeTime, type SeatRole } from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  DemoNotice,
  Heading,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import {
  DEMO_WORKSPACE_NOTICE,
  loadShortlist,
  SHORTLIST_PRIVACY_NOTE,
  type ShortlistLoader,
} from '../workspace';

/** One shortlist and the people on it. Read-only. */
export function ShortlistScreen({
  organizationId,
  shortlistId,
  as,
  load = loadShortlist,
  onBack,
  onOpenProfile,
  onOpenApplication,
}: {
  organizationId: string;
  shortlistId: string;
  as?: SeatRole;
  load?: ShortlistLoader;
  onBack: () => void;
  onOpenProfile: (profileId: string) => void;
  onOpenApplication: (listingId: string, applicantId: string) => void;
}) {
  const loader = useCallback(
    () => load(organizationId, shortlistId, as),
    [load, organizationId, shortlistId, as],
  );
  const { state, reload } = useLoaded(loader);

  if (state.status === 'loading') {
    return (
      <Screen testID="shortlist">
        <LoadingState label="Loading shortlist" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="shortlist">
        <StateMessage
          title="Shortlist not found"
          body="This shortlist does not exist, or your seat does not include it."
          action={<Button label="Back" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="shortlist">
        <StateMessage
          tone="error"
          title="We couldn't load this shortlist"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { detail } = state.value;
  const now = new Date();
  return (
    <Screen testID="shortlist">
      <Heading level="title">{detail.shortlist.name}</Heading>
      <Text variant="small">
        {detail.organization.name} · Started by {detail.shortlist.createdBy}
      </Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(detail.viewer.name)} />
      <Text variant="small" muted>
        {SHORTLIST_PRIVACY_NOTE}
      </Text>
      {detail.entries.length === 0 ? (
        <StateMessage title="Nobody on this shortlist" body="People the team adds appear here." />
      ) : (
        detail.entries.map((entry) => {
          const application = entry.application;
          const profileId = entry.profileId;
          return (
            <View key={entry.id} style={styles.entry}>
              <MessageRow
                title={entry.name}
                meta={[
                  entry.location,
                  ...(entry.notes > 0
                    ? [`${entry.notes} team ${entry.notes === 1 ? 'note' : 'notes'}`]
                    : []),
                ]}
                lines={[entry.headline, `Added by ${entry.addedBy}`]}
                time={formatRelativeTime(entry.addedAt, now)}
                unread={false}
              />
              {application ? (
                <Button
                  variant="secondary"
                  label="Open application"
                  accessibilityHint={entry.name}
                  onPress={() => onOpenApplication(application.listingId, application.applicantId)}
                />
              ) : null}
              {profileId ? (
                <Button
                  variant="secondary"
                  label="Public profile"
                  accessibilityHint={entry.name}
                  onPress={() => onOpenProfile(profileId)}
                />
              ) : null}
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  entry: { gap: spacing.sm },
});
