import type { DiscoverItem } from '@film/contracts';
import {
  disciplineGroups,
  seatCan,
  shortlistsByProfile,
  talentRuling,
  type DisciplineGroupKey,
  type SeatRole,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  DemoNotice,
  Heading,
  LoadingState,
  ResultCard,
  Screen,
  SearchField,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import {
  DEMO_WORKSPACE_NOTICE,
  loadShortlists,
  loadTalent,
  loadWorkspace,
  type ShortlistsLoader,
  type TalentLoader,
  type WorkspaceLoader,
} from '../workspace';

type Filters = { q?: string; group?: DisciplineGroupKey; available?: 'true' };
type Results =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: DiscoverItem[]; total: number };

/**
 * Talent search for a seat that includes it. It searches only what members have made
 * public: the same profiles as Discover. A seat without it is told so, and nothing is
 * searched or loaded for it. Read-only: no saving and no messaging.
 */
export function TalentSearchScreen({
  organizationId,
  as,
  loadSeat = loadWorkspace,
  loadLists = loadShortlists,
  search = loadTalent,
  onBack,
  onOpenPerson,
}: {
  organizationId: string;
  as?: SeatRole;
  loadSeat?: WorkspaceLoader;
  loadLists?: ShortlistsLoader;
  search?: TalentLoader;
  onBack: () => void;
  onOpenPerson: (id: string) => void;
}) {
  const seatLoader = useCallback(
    () => loadSeat(organizationId, as),
    [loadSeat, organizationId, as],
  );
  const { state, reload } = useLoaded(seatLoader);
  const allowed =
    state.status === 'ready' && seatCan(state.value.workspace.viewingAs, 'talent.search');
  const [filters, setFilters] = useState<Filters>({});
  const [text, setText] = useState('');
  const [results, setResults] = useState<Results>({ status: 'loading' });
  const [onLists, setOnLists] = useState<Map<string, string[]>>(new Map());
  const request = useRef(0);

  const run = useCallback(
    async (next: Filters) => {
      const id = (request.current += 1);
      setFilters(next);
      setResults({ status: 'loading' });
      const result = await search(next);
      if (id !== request.current) return;
      setResults(
        result.ok
          ? { status: 'ready', items: result.page.items, total: result.page.total }
          : { status: 'error' },
      );
    },
    [search],
  );

  useEffect(() => {
    if (!allowed) return;
    void run({});
    void loadLists(organizationId, as).then((lists) => {
      if (lists.ok) setOnLists(shortlistsByProfile(lists.page.shortlists));
    });
  }, [allowed, run, loadLists, organizationId, as]);

  if (state.status === 'loading') {
    return (
      <Screen testID="talent-search">
        <LoadingState label="Loading talent search" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="talent-search">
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
      <Screen testID="talent-search">
        <StateMessage
          tone="error"
          title="We couldn't load talent search"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { organization, viewer, viewingAs } = state.value.workspace;
  const ruling = talentRuling(viewingAs);
  if (!ruling.canSearch) {
    return (
      <Screen testID="talent-search">
        <Heading level="title">Talent search</Heading>
        <Text variant="small">{organization.name}</Text>
        <StateMessage
          title="Your seat does not include talent search"
          body={ruling.note}
          action={<Button variant="secondary" label="Back to the workspace" onPress={onBack} />}
        />
      </Screen>
    );
  }

  const hasFilters = Boolean(filters.q || filters.group || filters.available);
  return (
    <Screen testID="talent-search">
      <Heading level="title">Talent search</Heading>
      <Text variant="small">{organization.name}</Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(viewer.name)} />
      <Text variant="small" muted>
        {ruling.note} Talent search shows only what members have made public: the same profiles as
        Discover. Saving and messaging open with partner accounts; nothing can be changed here.
      </Text>
      <SearchField
        label="Search by name, skill or role"
        value={text}
        onChangeText={setText}
        onSubmit={() => void run({ ...filters, q: text.trim() || undefined })}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="toolbar"
        accessibilityLabel="Discipline and availability"
      >
        <Chip
          label="Available now"
          selected={filters.available === 'true'}
          onPress={() =>
            void run({ ...filters, available: filters.available === 'true' ? undefined : 'true' })
          }
        />
        {disciplineGroups.map((group) => (
          <Chip
            key={group.key}
            label={group.label}
            selected={filters.group === group.key}
            onPress={() =>
              void run({ ...filters, group: filters.group === group.key ? undefined : group.key })
            }
          />
        ))}
      </ScrollView>
      {results.status === 'loading' ? <LoadingState label="Searching" /> : null}
      {results.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't run that search"
          body="Check your connection and try again. Your filters are still set."
          action={<Button label="Try again" onPress={() => void run(filters)} />}
        />
      ) : null}
      {results.status === 'ready' && results.items.length === 0 ? (
        <StateMessage
          title="No matches"
          body={
            hasFilters
              ? 'Try fewer filters or a different word.'
              : 'No public profiles have been published yet.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                label="Clear filters"
                onPress={() => {
                  setText('');
                  void run({});
                }}
              />
            ) : undefined
          }
        />
      ) : null}
      {results.status === 'ready' && results.items.length > 0 ? (
        <>
          <Text variant="small" muted accessibilityLiveRegion="polite">
            {results.total} {results.total === 1 ? 'person' : 'people'}
            {results.total > results.items.length
              ? `, showing the first ${results.items.length}`
              : ''}
          </Text>
          {results.items.map((item) => {
            const lists = onLists.get(item.id) ?? [];
            return (
              <View key={item.id} style={styles.item}>
                <ResultCard
                  item={item}
                  onOpenPerson={onOpenPerson}
                  onOpenProject={() => undefined}
                  onOpenOrganization={() => undefined}
                />
                <Text variant="small" muted>
                  {lists.length > 0 ? `On: ${lists.join(', ')}` : 'Not on a shortlist'}
                </Text>
              </View>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm, paddingRight: spacing.md },
  item: { gap: spacing.xs },
});
