import {
  filterMyApplications,
  formatDate,
  isOpenApplication,
  myApplicationCounts,
  myApplicationFilters,
  myApplicationStatusLabels,
  opportunityKindLabel,
  type MyApplicationFilterKey,
} from '@film/domain';
import { spacing } from '@film/ui';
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
} from '../components';
import { applicationsDemoNotice, loadApplications, type ApplicationsLoader } from '../applications';
import { useLoaded } from '../messaging';

const emptyText: Record<MyApplicationFilterKey, { title: string; body: string }> = {
  all: {
    title: 'No applications yet',
    body: 'When you apply to an opportunity, it appears here with its status.',
  },
  open: { title: 'Nothing in progress', body: 'You have no applications waiting on a decision.' },
  closed: { title: 'Nothing finished', body: 'Applications that have ended will appear here.' },
};

/** The member's applications, most recently updated first. Read-only. */
export function MyApplicationsScreen({
  load = loadApplications,
  onOpen,
}: {
  load?: ApplicationsLoader;
  onOpen: (id: string) => void;
}) {
  const { state, reload } = useLoaded(load);
  const [filter, setFilter] = useState<MyApplicationFilterKey>('all');

  if (state.status === 'loading') {
    return (
      <Screen testID="my-applications">
        <LoadingState label="Loading your applications" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="my-applications">
        <StateMessage title={emptyText.all.title} body={emptyText.all.body} />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="my-applications">
        <StateMessage
          tone="error"
          title="We couldn't load your applications"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { viewer, items } = state.value.applications;
  const counts = myApplicationCounts(items);
  const shown = filterMyApplications(items, filter);
  return (
    <Screen testID="my-applications">
      <DemoNotice text={applicationsDemoNotice(viewer.name)} />
      <View style={styles.chips} accessibilityRole="tablist">
        {myApplicationFilters.map((item) => (
          <Chip
            key={item.key}
            label={`${item.label} (${counts[item.key]})`}
            selected={item.key === filter}
            onPress={() => setFilter(item.key)}
          />
        ))}
      </View>
      {shown.length === 0 ? (
        <StateMessage title={emptyText[filter].title} body={emptyText[filter].body} />
      ) : (
        shown.map((item) => (
          <MessageRow
            key={item.id}
            title={item.listing.title}
            meta={[
              myApplicationStatusLabels[item.status],
              opportunityKindLabel(item.listing.kind),
              item.listing.organizationName,
            ]}
            lines={[`Receipt ${item.reference}`]}
            time={`Sent ${formatDate(item.sentAt.slice(0, 10))}`}
            unread={isOpenApplication(item.status)}
            onPress={() => onOpen(item.id)}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
