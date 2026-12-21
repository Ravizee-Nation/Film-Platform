import { dayLabel, threadStatusLabels, timeLabel, type SeatRole } from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  ListRow,
  LoadingState,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import { usePalette } from '../theme';
import {
  DEMO_WORKSPACE_NOTICE,
  loadOrganizationThread,
  ORGANIZATION_INBOX_NOTE,
  type OrganizationThreadLoader,
} from '../workspace';

/** One conversation between the organization and a person. Read-only. */
export function OrgThreadScreen({
  organizationId,
  threadId,
  as,
  load = loadOrganizationThread,
  onBack,
  onOpenProfile,
  onOpenApplication,
}: {
  organizationId: string;
  threadId: string;
  as?: SeatRole;
  load?: OrganizationThreadLoader;
  onBack: () => void;
  onOpenProfile: (profileId: string) => void;
  onOpenApplication: (listingId: string, applicantId: string) => void;
}) {
  const palette = usePalette();
  const loader = useCallback(
    () => load(organizationId, threadId, as),
    [load, organizationId, threadId, as],
  );
  const { state, reload } = useLoaded(loader);

  if (state.status === 'loading') {
    return (
      <Screen testID="org-thread">
        <LoadingState label="Loading conversation" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="org-thread">
        <StateMessage
          title="Conversation not found"
          body="This conversation does not exist, or your seat does not include it."
          action={<Button label="Back" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="org-thread">
        <StateMessage
          tone="error"
          title="We couldn't load this conversation"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { detail } = state.value;
  const { thread, organization } = detail;
  const topic = thread.topic;
  const profileId = thread.person.profileId;
  const now = new Date();
  let lastDay = '';
  return (
    <Screen testID="org-thread">
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(detail.viewer.name)} />
      <Card>
        <Heading level="title">{thread.person.name}</Heading>
        <Text muted>{thread.person.headline}</Text>
        <Text variant="small">
          {threadStatusLabels[thread.status]} · Handled by {thread.handledBy}
        </Text>
        {thread.status === 'request_pending' ? (
          <Text variant="small">
            {thread.person.name} has not applied to a listing, so this first message is a request.
            They choose whether to accept it; until they do, the organization cannot send another.
          </Text>
        ) : null}
        {topic.kind === 'application' ? (
          <ListRow
            label={`Application to ${topic.title}`}
            onPress={() => onOpenApplication(topic.listingId, topic.applicantId)}
          />
        ) : null}
        {profileId ? (
          <ListRow label="Public profile" onPress={() => onOpenProfile(profileId)} />
        ) : null}
      </Card>
      <Text variant="small" muted>
        {ORGANIZATION_INBOX_NOTE}
      </Text>
      {detail.messages.map((message) => {
        const mine = message.from === 'organization';
        const who = mine ? `${message.author}, for ${organization.name}` : message.author;
        const time = `${timeLabel(message.sentAt)} UTC`;
        const day = dayLabel(message.sentAt, now);
        const showDay = day !== lastDay;
        lastDay = day;
        return (
          <View key={message.id} style={styles.day}>
            {showDay ? (
              <Text variant="small" muted accessibilityRole="header">
                {day}
              </Text>
            ) : null}
            <View
              accessible
              accessibilityLabel={`${who}, ${time}. ${message.body}`}
              testID="message"
              style={[
                styles.bubble,
                { borderColor: mine ? palette.accent : palette.border },
                mine ? styles.mine : styles.theirs,
              ]}
            >
              <Text variant="small" muted>
                {who} · {time}
              </Text>
              <Text>{message.body}</Text>
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  day: { gap: spacing.sm },
  bubble: {
    maxWidth: '88%',
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    gap: spacing.xs,
  },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
});
