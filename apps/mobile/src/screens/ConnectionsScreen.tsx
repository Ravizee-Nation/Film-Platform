import { connectionRules, connectionsSummary, formatDate, oldestRequestsFirst } from '@film/domain';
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
import { loadConnections, type ConnectionsLoader } from '../connections';
import { useLoaded } from '../messaging';

const day = (iso: string) => formatDate(iso.slice(0, 10));

/** A fictional member's connections, requests and follows. Read-only. */
export function ConnectionsScreen({
  load = loadConnections,
  onOpenPerson,
}: {
  load?: ConnectionsLoader;
  onOpenPerson: (id: string) => void;
}) {
  const { state, reload } = useLoaded(load);
  if (state.status === 'loading') {
    return (
      <Screen testID="connections">
        <LoadingState label="Loading connections" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="connections">
        <StateMessage
          title="No connections yet"
          body="Connections open with member accounts. Until then you can browse people in Discover."
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="connections">
        <StateMessage
          tone="error"
          title="We couldn't load connections"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }
  const overview = state.value.overview;
  return (
    <Screen testID="connections">
      <DemoNotice
        text={`Demonstration. These are a fictional member’s connections (${overview.viewer.name}), not yours. Nothing can be requested, accepted or removed until member accounts exist.`}
      />
      <Text testID="connections-summary">{connectionsSummary(overview)}</Text>
      <Heading level="heading">Requests to connect</Heading>
      {overview.incoming.length === 0 ? <Text muted>Nobody is waiting for an answer.</Text> : null}
      {oldestRequestsFirst(overview.incoming).map((request) => (
        <ListRow
          key={request.id}
          label={request.name}
          detail={`${request.headline} · asked ${day(request.requestedAt)}`}
          onPress={() => onOpenPerson(request.id)}
        />
      ))}
      <Heading level="heading">Connections</Heading>
      {overview.connections.length === 0 ? <Text muted>No connections yet.</Text> : null}
      {overview.connections.map((person) => (
        <ListRow
          key={person.id}
          label={person.name}
          detail={`${person.headline} · since ${day(person.connectedAt)}`}
          onPress={() => onOpenPerson(person.id)}
        />
      ))}
      <Card>
        <Heading level="heading">Following</Heading>
        {overview.following.map((item) => (
          <Text key={item.id}>
            {item.name}{' '}
            <Text variant="small" muted>
              · {item.detail}
            </Text>
          </Text>
        ))}
        <Text variant="small" muted>
          {overview.followerCount}{' '}
          {overview.followerCount === 1 ? 'person follows' : 'people follow'} this member. Followers
          are shown as a number, not a list.
        </Text>
      </Card>
      <Card>
        <Heading level="heading">How connecting works</Heading>
        {connectionRules.map((rule) => (
          <Text key={rule} variant="small" muted>
            • {rule}
          </Text>
        ))}
      </Card>
    </Screen>
  );
}
