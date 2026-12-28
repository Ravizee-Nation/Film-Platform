import type { DiscoverItem } from '@film/contracts';
import {
  describeDiscoverQuery,
  disciplineGroups,
  discoverTypes,
  initialListState,
  listReducer,
  type DiscoverType,
  type ListAction,
  type ListState,
  canSaveSearch,
  isSearchSaved,
  SAVED_SEARCHES_MAX,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  LoadingState,
  ResultCard,
  SearchField,
  StateMessage,
  Text,
} from '../components';
import { loadDiscoverPage, type DiscoverFilters, type DiscoverLoader } from '../directory';
import { useSavedSearches, type SavedSearchStore } from '../saved';
import { usePalette } from '../theme';

type State = ListState<DiscoverItem, DiscoverFilters>;
type Action = ListAction<DiscoverItem, DiscoverFilters>;
const reducer = (state: State, action: Action) => listReducer(state, action);
const START: DiscoverFilters = { type: 'people' };

/** Discover: search people, projects and organizations, with filters and every state. */
export function DiscoverScreen({
  load = loadDiscoverPage,
  initial = START,
  savedStore,
  onOpenSaved,
}: {
  load?: DiscoverLoader;
  /** The search to start with, e.g. one opened from the saved list. */
  initial?: DiscoverFilters;
  savedStore?: SavedSearchStore;
  /** Opens the saved searches. Leave out to hide saving. */
  onOpenSaved?: () => void;
}) {
  const palette = usePalette();
  const router = useRouter();
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    initialListState<DiscoverItem, DiscoverFilters>(initial),
  );
  const [text, setText] = useState(initial.q ?? '');
  const { saved, save } = useSavedSearches(savedStore);
  const [locations, setLocations] = useState<string[]>([]);
  const request = useRef(0);
  const filters = state.query;

  const search = useCallback(
    async (next: DiscoverFilters) => {
      const requestId = (request.current += 1);
      dispatch({ type: 'load', query: next, requestId });
      const result = await load(next);
      if (result.ok) setLocations(result.page.locations);
      dispatch(
        result.ok
          ? { type: 'loaded', requestId, page: result.page }
          : { type: 'failed', requestId },
      );
    },
    [load],
  );

  useEffect(() => {
    void search(initial);
    // The starting search is read once; the route remounts the screen for a new one.
  }, [search]);

  const loadMore = useCallback(async () => {
    if (state.status !== 'ready' || !state.nextCursor || state.more === 'loading') return;
    const requestId = request.current;
    dispatch({ type: 'more' });
    const result = await load(filters, state.nextCursor);
    dispatch(
      result.ok
        ? { type: 'moreLoaded', requestId, page: result.page }
        : { type: 'moreFailed', requestId },
    );
  }, [filters, load, state.more, state.nextCursor, state.status]);

  const changeType = (type: DiscoverType) => void search({ type, q: filters.q });
  const hasFilters = Boolean(
    filters.q || filters.group || filters.location || filters.available === 'true',
  );
  const clear = () => {
    setText('');
    void search({ type: filters.type });
  };
  const summary = describeDiscoverQuery(filters);

  const header = (
    <View style={styles.header}>
      {state.demo ? (
        <View style={[styles.banner, { borderColor: palette.border }]}>
          <Text variant="small" muted>
            Demonstration content. Every person, project and organization shown is fictional.
          </Text>
        </View>
      ) : null}
      <SearchField
        label="Search by name, skill, role or title"
        value={text}
        onChangeText={setText}
        onSubmit={() => void search({ ...filters, q: text.trim() || undefined })}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="toolbar"
        accessibilityLabel="What to search"
      >
        {discoverTypes.map((type) => (
          <Chip
            key={type.key}
            label={type.label}
            selected={filters.type === type.key}
            onPress={() => changeType(type.key)}
          />
        ))}
      </ScrollView>
      {filters.type === 'people' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          accessibilityRole="toolbar"
          accessibilityLabel="Discipline"
        >
          {disciplineGroups.map((group) => (
            <Chip
              key={group.key}
              label={group.label}
              selected={filters.group === group.key}
              onPress={() =>
                void search({
                  ...filters,
                  group: filters.group === group.key ? undefined : group.key,
                })
              }
            />
          ))}
        </ScrollView>
      ) : null}
      {locations.length > 0 || filters.type === 'people' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          accessibilityRole="toolbar"
          accessibilityLabel="Location and availability"
        >
          {filters.type === 'people' ? (
            <Chip
              label="Available now"
              selected={filters.available === 'true'}
              onPress={() =>
                void search({
                  ...filters,
                  available: filters.available === 'true' ? undefined : 'true',
                })
              }
            />
          ) : null}
          {locations.map((location) => (
            <Chip
              key={location}
              label={location}
              selected={filters.location === location}
              onPress={() =>
                void search({
                  ...filters,
                  location: filters.location === location ? undefined : location,
                })
              }
            />
          ))}
        </ScrollView>
      ) : null}
      {state.status === 'ready' || state.status === 'empty' ? (
        <Text variant="small" muted accessibilityLiveRegion="polite">
          {state.status === 'ready'
            ? `${summary}: ${state.total} ${state.total === 1 ? 'result' : 'results'}`
            : `${summary}: no results`}
        </Text>
      ) : null}
      {onOpenSaved ? (
        <View style={styles.saving}>
          {canSaveSearch(filters) && (state.status === 'ready' || state.status === 'empty') ? (
            isSearchSaved(saved, filters) ? (
              <Text variant="small" muted accessibilityLiveRegion="polite">
                This search is saved.
              </Text>
            ) : saved.length >= SAVED_SEARCHES_MAX ? (
              <Text variant="small" muted>
                You have {SAVED_SEARCHES_MAX} saved searches, the most that can be kept. Remove one
                to save another.
              </Text>
            ) : (
              <Button variant="secondary" label="Save this search" onPress={() => save(filters)} />
            )
          ) : null}
          <Button
            variant="secondary"
            label={`Saved searches (${saved.length})`}
            onPress={onOpenSaved}
          />
        </View>
      ) : null}
      {state.status === 'loading' ? <LoadingState label="Searching" /> : null}
      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't run that search"
          body="Check your connection and try again. Your filters are still set."
          action={<Button label="Try again" onPress={() => void search(filters)} />}
        />
      ) : null}
      {state.status === 'empty' ? (
        <StateMessage
          title="No matches"
          body={
            hasFilters
              ? 'Try fewer filters, a broader location or a different word.'
              : 'Nothing has been published here yet.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" label="Clear filters" onPress={clear} />
            ) : undefined
          }
        />
      ) : null}
    </View>
  );

  const footer =
    state.status !== 'ready' ? undefined : (
      <View style={styles.footer}>
        {state.more === 'loading' ? <LoadingState label="Loading more" count={1} /> : null}
        {state.more === 'error' ? (
          <StateMessage
            tone="error"
            title="We couldn't load more"
            body="The results above are still here."
            action={
              <Button
                variant="secondary"
                label="Try loading more again"
                onPress={() => void loadMore()}
              />
            }
          />
        ) : null}
      </View>
    );

  return (
    <FlatList
      testID="discover-results"
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      data={state.status === 'ready' ? state.items : []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <ResultCard
          item={item}
          onOpenPerson={(id) => router.push({ pathname: '/people/[id]', params: { id } })}
          onOpenProject={(id) => router.push({ pathname: '/projects/[id]', params: { id } })}
          onOpenOrganization={(id) =>
            router.push({ pathname: '/organizations/[id]', params: { id } })
          }
        />
      )}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.6}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { padding: spacing.md },
  header: { gap: spacing.md, marginBottom: spacing.md },
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  chips: { gap: spacing.sm, paddingRight: spacing.md },
  saving: { gap: spacing.sm },
  separator: { height: spacing.md },
  footer: { marginTop: spacing.md, gap: spacing.md },
});
