import { formatDate, savedSearchLabel, type SearchFilters } from '@film/domain';
import { Button, Card, Heading, Screen, StateMessage, Text } from '../components';
import { SAVED_ON_PHONE_NOTE, useSavedSearches, type SavedSearchStore } from '../saved';

/** The Discover searches kept in this app session: run one again, or remove it. */
export function SavedSearchesScreen({
  store,
  onRun,
  onBack,
}: {
  store?: SavedSearchStore;
  onRun: (filters: SearchFilters) => void;
  onBack: () => void;
}) {
  const { saved, remove } = useSavedSearches(store);
  return (
    <Screen testID="saved-searches">
      <Heading level="title">Saved searches</Heading>
      <Text variant="small" muted>
        {SAVED_ON_PHONE_NOTE}
      </Text>
      {saved.length === 0 ? (
        <StateMessage
          title="No saved searches"
          body="Set a filter or search for a word in Discover, then choose “Save this search”."
          action={<Button variant="secondary" label="Back to Discover" onPress={onBack} />}
        />
      ) : (
        saved.map((search) => {
          const label = savedSearchLabel(search);
          return (
            <Card key={search.id}>
              <Heading level="heading">{label}</Heading>
              <Text variant="small" muted>
                Saved {formatDate(search.savedAt.slice(0, 10))}
              </Text>
              <Button
                label="Run this search"
                accessibilityHint={label}
                onPress={() => onRun(search)}
              />
              <Button
                variant="secondary"
                label="Remove"
                accessibilityHint={label}
                onPress={() => remove(search.id)}
              />
            </Card>
          );
        })
      )}
    </Screen>
  );
}
