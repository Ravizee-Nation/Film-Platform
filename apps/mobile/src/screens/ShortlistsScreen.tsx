import { formatRelativeTime, type SeatRole } from '@film/domain';
import { useCallback } from 'react';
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
  loadShortlists,
  SHORTLIST_PRIVACY_NOTE,
  type ShortlistsLoader,
} from '../workspace';

const people = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`;

/** The organization's shortlists. Read-only. */
export function ShortlistsScreen({
  organizationId,
  as,
  load = loadShortlists,
  onBack,
  onOpenShortlist,
}: {
  organizationId: string;
  as?: SeatRole;
  load?: ShortlistsLoader;
  onBack: () => void;
  onOpenShortlist: (shortlistId: string) => void;
}) {
  const loader = useCallback(() => load(organizationId, as), [load, organizationId, as]);
  const { state, reload } = useLoaded(loader);

  if (state.status === 'loading') {
    return (
      <Screen testID="shortlists">
        <LoadingState label="Loading shortlists" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="shortlists">
        <StateMessage
          title="Workspace not found"
          body="This organization does not exist, or you do not hold a seat in it."
          action={<Button label="Back" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="shortlists">
        <StateMessage
          tone="error"
          title="We couldn't load the shortlists"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { page } = state.value;
  const now = new Date();
  return (
    <Screen testID="shortlists">
      <Heading level="title">Shortlists</Heading>
      <Text variant="small">{page.organization.name}</Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(page.viewer.name)} />
      <Text variant="small" muted>
        {SHORTLIST_PRIVACY_NOTE}
      </Text>
      {page.shortlists.length === 0 ? (
        <StateMessage
          title="No shortlists yet"
          body="A shortlist appears here when the team shortlists an applicant or saves someone from talent search."
        />
      ) : (
        page.shortlists.map((shortlist) => (
          <MessageRow
            key={shortlist.id}
            title={shortlist.name}
            meta={[
              people(shortlist.entries),
              shortlist.kind === 'listing' ? 'From a listing' : 'Saved from talent search',
            ]}
            lines={[`Started by ${shortlist.createdBy}`]}
            time={`Updated ${formatRelativeTime(shortlist.updatedAt, now)}`}
            unread={false}
            onPress={() => onOpenShortlist(shortlist.id)}
          />
        ))
      )}
    </Screen>
  );
}
