import {
  filterThreads,
  formatRelativeTime,
  inboxRuling,
  threadCounts,
  threadFilters,
  threadStatusLabels,
  type SeatRole,
  type ThreadFilterKey,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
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
  loadOrganizationInbox,
  ORGANIZATION_INBOX_NOTE,
  type OrganizationInboxLoader,
} from '../workspace';

const emptyText: Record<ThreadFilterKey, string> = {
  all: 'No conversations yet',
  needs_reply: 'Nothing needs a reply',
  waiting: 'Not waiting on anyone',
  request_pending: 'No requests waiting',
  closed: 'No closed conversations',
};

/** The organization's conversations with people. Read-only. */
export function OrgInboxScreen({
  organizationId,
  as,
  load = loadOrganizationInbox,
  onBack,
  onOpenThread,
}: {
  organizationId: string;
  as?: SeatRole;
  load?: OrganizationInboxLoader;
  onBack: () => void;
  onOpenThread: (threadId: string) => void;
}) {
  const loader = useCallback(() => load(organizationId, as), [load, organizationId, as]);
  const { state, reload } = useLoaded(loader);
  const [filter, setFilter] = useState<ThreadFilterKey>('all');

  if (state.status === 'loading') {
    return (
      <Screen testID="org-inbox">
        <LoadingState label="Loading conversations" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="org-inbox">
        <StateMessage
          title="Inbox not found"
          body="This organization does not exist, or your seat does not include its inbox."
          action={<Button label="Back" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="org-inbox">
        <StateMessage
          tone="error"
          title="We couldn't load the conversations"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { inbox } = state.value;
  const counts = threadCounts(inbox.threads);
  const shown = filterThreads(inbox.threads, filter);
  const now = new Date();
  return (
    <Screen testID="org-inbox">
      <Heading level="title">Inbox</Heading>
      <Text variant="small">{inbox.organization.name}</Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(inbox.viewer.name)} />
      <Text variant="small" muted>
        {inboxRuling(inbox.viewingAs).note} {ORGANIZATION_INBOX_NOTE}
      </Text>
      <View style={styles.chips} accessibilityRole="tablist">
        {threadFilters.map((item) => (
          <Chip
            key={item.key}
            label={`${item.label} (${counts[item.key]})`}
            selected={item.key === filter}
            onPress={() => setFilter(item.key)}
          />
        ))}
      </View>
      {shown.length === 0 ? (
        <StateMessage
          title={emptyText[filter]}
          body="Conversations with applicants and people the team contacts appear here."
        />
      ) : (
        shown.map((thread) => (
          <MessageRow
            key={thread.id}
            title={thread.person.name}
            meta={[
              threadStatusLabels[thread.status],
              thread.topic.kind === 'application' ? 'Application' : 'Introduction',
              `Handled by ${thread.handledBy}`,
            ]}
            lines={[
              thread.topic.kind === 'application' ? thread.topic.title : thread.person.headline,
              thread.preview,
            ]}
            time={formatRelativeTime(thread.lastMessageAt, now)}
            unread={thread.status === 'needs_reply'}
            onPress={() => onOpenThread(thread.id)}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
