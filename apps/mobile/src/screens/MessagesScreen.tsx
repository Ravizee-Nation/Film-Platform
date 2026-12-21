import {
  conversationKindLabels,
  filterInbox,
  formatRelativeTime,
  inboxCounts,
  inboxFilters,
  type InboxFilterKey,
} from '@film/domain';
import { sectionByKey, spacing } from '@film/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  DemoNotice,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadInbox, useLoaded, type InboxLoader } from '../messaging';

const emptyText: Record<InboxFilterKey, { title: string; body: string }> = {
  all: {
    title: 'No conversations yet',
    body: 'Conversations with people and organizations you are connected to will appear here.',
  },
  unread: { title: 'Nothing unread', body: 'You have read every conversation in your inbox.' },
  requests: {
    title: 'No message requests',
    body: 'Messages from people you are not connected to wait here until you decide.',
  },
};

/** The Messages tab: conversations, unread ones, or message requests. Read-only. */
export function MessagesScreen({ load = loadInbox }: { load?: InboxLoader }) {
  const router = useRouter();
  const { summary, empty } = sectionByKey('messages');
  const { state, reload } = useLoaded(load);
  const [filter, setFilter] = useState<InboxFilterKey>('all');

  if (state.status === 'loading') {
    return (
      <Screen testID="section-messages">
        <LoadingState label="Loading messages" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="section-messages">
        <Text muted>{summary}</Text>
        <StateMessage title={empty.title} body={empty.body} />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="section-messages">
        <StateMessage
          tone="error"
          title="We couldn't load your messages"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { viewer, conversations } = state.value.inbox;
  const counts = inboxCounts(conversations);
  const shown = filterInbox(conversations, filter);
  const now = new Date();
  return (
    <Screen testID="section-messages">
      <DemoNotice
        text={`Demonstration inbox. ${viewer.name} and everyone writing to them are fictional. Messaging is not switched on: nothing can be sent, accepted or changed here.`}
      />
      <View style={styles.chips} accessibilityRole="tablist">
        {inboxFilters.map((item) => (
          <Chip
            key={item.key}
            label={
              item.key !== 'all' && counts[item.key] > 0
                ? `${item.label} (${counts[item.key]})`
                : item.label
            }
            selected={item.key === filter}
            onPress={() => setFilter(item.key)}
          />
        ))}
      </View>
      {filter === 'requests' && shown.length > 0 ? (
        <Text variant="small" muted>
          These people are not connected to you. They can send one message and cannot see whether
          you have read it. Nothing more arrives unless you accept.
        </Text>
      ) : null}
      {shown.length === 0 ? (
        <StateMessage title={emptyText[filter].title} body={emptyText[filter].body} />
      ) : (
        shown.map((conversation) => (
          <MessageRow
            key={conversation.id}
            title={conversation.with.name}
            meta={[
              conversationKindLabels[conversation.kind],
              conversation.with.verified ? 'Verified' : 'Not verified',
              ...(conversation.unread > 0 ? [`${conversation.unread} unread`] : []),
            ]}
            lines={[
              ...(conversation.context ? [`Re: ${conversation.context.label}`] : []),
              conversation.preview,
            ]}
            time={formatRelativeTime(conversation.lastMessageAt, now)}
            unread={conversation.unread > 0}
            onPress={() =>
              router.push({ pathname: '/messages/[id]', params: { id: conversation.id } })
            }
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
