import type { OpportunitySummary } from '@film/contracts';
import {
  describeOpportunityQuery,
  disciplineGroups,
  initialListState,
  listReducer,
  opportunityCategories,
  type ListAction,
  type ListState,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  LoadingState,
  OpportunityCard,
  SearchField,
  StateMessage,
  Text,
} from '../components';
import {
  loadOpportunities,
  type OpportunityFilters,
  type OpportunityLoader,
} from '../opportunities';
import { usePalette } from '../theme';

type State = ListState<OpportunitySummary, OpportunityFilters>;
type Action = ListAction<OpportunitySummary, OpportunityFilters>;
const reducer = (state: State, action: Action) => listReducer(state, action);
const START: OpportunityFilters = { category: 'all' };

/** Opportunities: browse and filter listings, with every state. */
export function OpportunitiesScreen({ load = loadOpportunities }: { load?: OpportunityLoader }) {
  const palette = usePalette();
  const router = useRouter();
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    initialListState<OpportunitySummary, OpportunityFilters>(START),
  );
  const [text, setText] = useState('');
  const [locations, setLocations] = useState<string[]>([]);
  const [now, setNow] = useState(() => new Date());
  const request = useRef(0);
  const filters = state.query;

  const search = useCallback(
    async (next: OpportunityFilters) => {
      const requestId = (request.current += 1);
      dispatch({ type: 'load', query: next, requestId });
      const result = await load(next);
      if (result.ok) {
        setLocations(result.page.locations);
        setNow(new Date());
      }
      dispatch(
        result.ok
          ? { type: 'loaded', requestId, page: result.page }
          : { type: 'failed', requestId },
      );
    },
    [load],
  );

  useEffect(() => {
    void search(START);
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

  const hasFilters = Boolean(
    filters.q || filters.group || filters.location || filters.paid === 'true',
  );
  const narrowed = hasFilters || filters.category !== 'all';
  const showAll = () => {
    setText('');
    void search(START);
  };
  const summary = describeOpportunityQuery(filters);

  const header = (
    <View style={styles.header}>
      {state.demo ? (
        <View style={[styles.banner, { borderColor: palette.border }]}>
          <Text variant="small" muted>
            Demonstration content. Every listing and organization shown is fictional, and nothing
            here can be applied for.
          </Text>
        </View>
      ) : null}
      <Button
        variant="secondary"
        label="My applications"
        onPress={() => router.push('/applications')}
      />
      <Button
        variant="secondary"
        label="Saved opportunities"
        onPress={() => router.push('/saved-opportunities')}
      />
      <SearchField
        label="Search by title, organization or role"
        value={text}
        onChangeText={setText}
        onSubmit={() => void search({ ...filters, q: text.trim() || undefined })}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="toolbar"
        accessibilityLabel="Type of opportunity"
      >
        {opportunityCategories.map((category) => (
          <Chip
            key={category.key}
            label={category.label}
            selected={filters.category === category.key}
            onPress={() => void search({ ...filters, category: category.key })}
          />
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="toolbar"
        accessibilityLabel="Who it is for"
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="toolbar"
        accessibilityLabel="Pay and location"
      >
        <Chip
          label="Paid only"
          selected={filters.paid === 'true'}
          onPress={() =>
            void search({ ...filters, paid: filters.paid === 'true' ? undefined : 'true' })
          }
        />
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
      {state.status === 'ready' || state.status === 'empty' ? (
        <Text variant="small" muted accessibilityLiveRegion="polite">
          {state.status === 'ready'
            ? `${summary}: ${state.total} ${state.total === 1 ? 'listing' : 'listings'}`
            : `${summary}: no listings`}
        </Text>
      ) : null}
      {state.status === 'loading' ? <LoadingState label="Loading opportunities" /> : null}
      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't load opportunities"
          body="Check your connection and try again. Your filters are still set."
          action={<Button label="Try again" onPress={() => void search(filters)} />}
        />
      ) : null}
      {state.status === 'empty' ? (
        <StateMessage
          title="No listings match"
          body={
            narrowed
              ? 'Try another type, fewer filters or a different word.'
              : 'Nothing has been published here yet.'
          }
          action={
            narrowed ? (
              <Button variant="secondary" label="Show all opportunities" onPress={showAll} />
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
            body="The listings above are still here."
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
      testID="opportunity-results"
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      data={state.status === 'ready' ? state.items : []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <OpportunityCard
          listing={item}
          now={now}
          onOpen={(id) => router.push({ pathname: '/opportunity/[id]', params: { id } })}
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
  separator: { height: spacing.md },
  footer: { marginTop: spacing.md, gap: spacing.md },
});
