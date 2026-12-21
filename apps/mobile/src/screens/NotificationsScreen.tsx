import {
  formatRelativeTime,
  groupNotifications,
  notificationFilters,
  notificationKindLabels,
  unreadNotificationCount,
  type NotificationFilterKey,
} from '@film/domain';
import { notificationsDestination, spacing } from '@film/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  DemoNotice,
  ListRow,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadNotifications, targetRoute, useLoaded, type NotificationsLoader } from '../messaging';

/** Notifications, newest first, grouped by when they arrived. Read-only. */
export function NotificationsScreen({ load = loadNotifications }: { load?: NotificationsLoader }) {
  const router = useRouter();
  const { summary, empty } = notificationsDestination;
  const { state, reload } = useLoaded(load);
  const [filter, setFilter] = useState<NotificationFilterKey>('all');
  const settings = (
    <Card>
      <ListRow
        label="Notification settings"
        detail="Choose what you are told about"
        onPress={() => router.push('/notification-settings')}
      />
    </Card>
  );

  if (state.status === 'loading') {
    return (
      <Screen testID="notifications">
        <LoadingState label="Loading notifications" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="notifications">
        <Text muted>{summary}</Text>
        <StateMessage title={empty.title} body={empty.body} />
        {settings}
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="notifications">
        <StateMessage
          tone="error"
          title="We couldn't load your notifications"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { viewer, notifications } = state.value.page;
  const now = new Date();
  const groups = groupNotifications(notifications, filter, now);
  const unread = unreadNotificationCount(notifications);
  return (
    <Screen testID="notifications">
      <DemoNotice
        text={`Demonstration notifications. ${viewer.name} is fictional. Notifications are not switched on: nothing is sent to you, and these cannot be marked as read.`}
      />
      <View style={styles.chips}>
        {notificationFilters.map((item) => (
          <Chip
            key={item.key}
            label={item.key === 'unread' && unread > 0 ? `${item.label} (${unread})` : item.label}
            selected={item.key === filter}
            onPress={() => setFilter(item.key)}
          />
        ))}
      </View>
      {groups.length === 0 ? (
        <StateMessage
          title={filter === 'unread' ? 'Nothing unread' : empty.title}
          body={filter === 'unread' ? 'You are up to date.' : empty.body}
        />
      ) : (
        groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <Text variant="small" muted accessibilityRole="header">
              {group.label}
            </Text>
            {group.notifications.map((notification) => {
              const route = targetRoute(notification.target);
              return (
                <MessageRow
                  key={notification.id}
                  title={notification.title}
                  meta={[
                    notificationKindLabels[notification.kind],
                    ...(notification.read ? [] : ['Unread']),
                  ]}
                  lines={[notification.body]}
                  time={formatRelativeTime(notification.at, now)}
                  unread={!notification.read}
                  onPress={route ? () => router.push(route) : undefined}
                />
              );
            })}
          </View>
        ))
      )}
      {settings}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  group: { gap: spacing.sm },
});
