import type { StudioSharing } from '@film/contracts';
import {
  accessRequestStatusLabels,
  activeShares,
  ENDING_ACCESS_NOTE,
  formatDate,
  pendingRequests,
  shareReasonLabels,
  sharingSummary,
  workKindLabel,
} from '@film/domain';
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
import { loadSampleSharing, type SharingLoader } from '../studio';

type Party = StudioSharing['shares'][number]['recipient'];
const day = (iso: string) => formatDate(iso.slice(0, 10));
const partyLine = (party: Party) =>
  party.kind === 'organization'
    ? `${party.name} · ${party.verified ? 'Verified partner' : 'Not yet verified'}`
    : party.name;

/** A member's own view of who can open their work and who has asked to. Read-only. */
export function StudioSharingScreen({
  load = loadSampleSharing,
  onOpenApplication,
}: {
  load?: SharingLoader;
  onOpenApplication: (id: string) => void;
}) {
  const { state, reload } = useLoaded(load);

  if (state.status === 'loading') {
    return (
      <Screen testID="studio-sharing">
        <LoadingState label="Loading who can open your work" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="studio-sharing">
        <StateMessage
          title="Nothing has been shared"
          body="When you send work with an application or approve a request, it is listed here."
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="studio-sharing">
        <StateMessage
          tone="error"
          title="We couldn't load this screen"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const sharing = state.value.sharing;
  const active = activeShares(sharing.shares);
  const ended = sharing.shares.filter((share) => share.status === 'ended');
  const waiting = pendingRequests(sharing.requests);
  const decided = sharing.requests.filter((request) => request.status !== 'pending');
  const shareCard = (share: StudioSharing['shares'][number]) => (
    <View key={share.id} testID={`share-${share.id}`} style={styles.entry}>
      <Text style={styles.strong}>{partyLine(share.recipient)}</Text>
      <Text>Can open: {share.items.join(', ')}</Text>
      <Text variant="small" muted>
        {shareReasonLabels[share.reason]} · {share.context} · since {day(share.grantedAt)}
      </Text>
      {share.status === 'ended' && share.endedAt ? (
        <Text variant="small" muted>
          Access ended {day(share.endedAt)}. {share.endedReason}
        </Text>
      ) : null}
      {share.applicationId ? (
        <Button
          variant="secondary"
          label="See the application"
          accessibilityHint={`Your application to ${share.recipient.name}`}
          onPress={() => onOpenApplication(share.applicationId!)}
        />
      ) : null}
    </View>
  );

  return (
    <Screen testID="studio-sharing">
      <DemoNotice
        text={`Demonstration. ${sharing.viewer.name} and everyone named here are fictional. This is not your studio: nothing of yours has been shared with anyone.`}
      />
      <Text style={styles.strong}>{sharingSummary(sharing.shares)}</Text>

      <Card>
        <Heading level="heading">Requests waiting for you ({waiting.length})</Heading>
        {waiting.length === 0 ? <Text muted>Nobody is waiting on an answer.</Text> : null}
        {waiting.map((request) => (
          <View key={request.id} testID={`request-${request.id}`} style={styles.entry}>
            <Text style={styles.strong}>{partyLine(request.requester)}</Text>
            <Text>
              Asked to open {request.work.title} ({workKindLabel(request.work.kind)})
            </Text>
            {request.message ? <Text>“{request.message}”</Text> : null}
            <Text variant="small" muted>
              Asked {day(request.requestedAt)}
            </Text>
          </View>
        ))}
        <Text variant="small" muted>
          Until you approve a request, they can see only that the work exists. Approving and
          declining open with member accounts.
        </Text>
      </Card>

      <Card>
        <Heading level="heading">Who can open your work now ({active.length})</Heading>
        {active.length === 0 ? <Text muted>Nobody else can open your work.</Text> : null}
        {active.map(shareCard)}
        <Text variant="small" muted>
          {ENDING_ACCESS_NOTE} Ending access is not available yet.
        </Text>
      </Card>

      {ended.length > 0 ? (
        <Card>
          <Heading level="heading">Access that has ended ({ended.length})</Heading>
          {ended.map(shareCard)}
        </Card>
      ) : null}

      {decided.length > 0 ? (
        <Card>
          <Heading level="heading">Requests you have answered ({decided.length})</Heading>
          {decided.map((request) => (
            <View key={request.id} testID={`request-${request.id}`} style={styles.entry}>
              <Text style={styles.strong}>{partyLine(request.requester)}</Text>
              <Text>Asked to open {request.work.title}</Text>
              <Text variant="small" muted>
                {accessRequestStatusLabels[request.status]}
                {request.decidedAt ? ` · ${day(request.decidedAt)}` : ''}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  entry: { gap: spacing.xs, paddingVertical: spacing.xs },
  strong: { fontWeight: '600' },
});
