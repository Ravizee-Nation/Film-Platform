import { notificationsDestination } from '@film/ui';
import { Screen, StateMessage, Text } from '../components';

export function NotificationsScreen() {
  const { summary, empty } = notificationsDestination;
  return (
    <Screen testID="notifications">
      <Text muted>{summary}</Text>
      <StateMessage title={empty.title} body={empty.body} />
    </Screen>
  );
}
