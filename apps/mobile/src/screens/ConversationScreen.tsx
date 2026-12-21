import { conversationKindLabels, groupMessagesByDay, timeLabel } from '@film/domain';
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
  Pill,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadConversation, useLoaded, type ConversationLoader } from '../messaging';
import { usePalette } from '../theme';

/** One conversation, read-only. Requests are shown with what the member can do about them. */
export function ConversationScreen({
  id,
  load = loadConversation,
  onBack,
  onOpenProfile,
  onOpenOpportunity,
}: {
  id: string;
  load?: ConversationLoader;
  onBack: () => void;
  onOpenProfile: (id: string) => void;
  onOpenOpportunity: (id: string) => void;
}) {
  const palette = usePalette();
  const { state, reload } = useLoaded(useCallback(() => load(id), [id, load]));

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading conversation" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This conversation isn't available"
          body="It may have been removed, or you may not be part of it."
          action={<Button variant="secondary" label="Back to Messages" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this conversation"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const conversation = state.value.conversation;
  const other = conversation.with;
  const request = conversation.status === 'request';
  const { context } = conversation;
  const opportunityId = context?.opportunityId;
  return (
    <Screen testID="conversation">
      <DemoNotice text="Demonstration conversation. Everyone in it is fictional. Messaging is not switched on: nothing can be sent, accepted or changed here." />
      <Card>
        <View style={styles.pills}>
          <Pill label={request ? 'Message request' : conversationKindLabels[conversation.kind]} />
          <Pill label={other.verified ? 'Verified' : 'Not verified'} />
        </View>
        <Heading level="title">{other.name}</Heading>
        <Text muted>{other.headline}</Text>
        {other.profileId ? (
          <ListRow label="View profile" onPress={() => onOpenProfile(other.profileId as string)} />
        ) : null}
        {context ? (
          <ListRow
            label={`Re: ${context.label}`}
            onPress={opportunityId ? () => onOpenOpportunity(opportunityId) : undefined}
          />
        ) : null}
      </Card>

      {request ? (
        <Card>
          <Heading level="heading">You are not connected to {other.name}</Heading>
          <Text>
            They can send one message, and they cannot see whether you have read it. If you accept,
            the conversation moves to your inbox. If you decline, they are not told.
          </Text>
          {other.verified ? null : (
            <Text style={{ color: palette.danger }}>
              Take care: this person is not verified. Never pay a fee to have your work read, and do
              not send scripts or recordings outside the platform. You will be able to report and
              block from here.
            </Text>
          )}
        </Card>
      ) : null}

      {groupMessagesByDay(conversation.messages, new Date()).map((group) => (
        <View key={group.day} style={styles.day}>
          <Text variant="small" muted accessibilityRole="header">
            {group.label}
          </Text>
          {group.messages.map((message) => {
            const who = message.from === 'me' ? 'You' : message.senderName;
            const time = `${timeLabel(message.sentAt)} UTC`;
            return (
              <View
                key={message.id}
                accessible
                accessibilityLabel={`${who}, ${time}. ${message.body}`}
                testID="message"
                style={[
                  styles.bubble,
                  { borderColor: message.from === 'me' ? palette.accent : palette.border },
                  message.from === 'me' ? styles.mine : styles.theirs,
                ]}
              >
                <Text variant="small" muted>
                  {who} · {time}
                </Text>
                <Text>{message.body}</Text>
              </View>
            );
          })}
        </View>
      ))}

      <Card>
        <Heading level="heading">
          {request ? 'Accepting and declining' : 'Replying'} is not available yet
        </Heading>
        <Text muted>
          {request
            ? 'Accept, decline, block and report open with member accounts. Until then requests can only be read.'
            : 'Sending messages opens with member accounts. Messages will be plain text, readable only by the people in the conversation.'}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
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
