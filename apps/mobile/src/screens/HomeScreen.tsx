import type { FeedItem } from '@film/contracts';
import { feedFilters, feedReducer, initialFeedState, type FeedFilterKey } from '@film/domain';
import { spacing } from '@film/ui';
import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, FeedCard, LoadingState, StateMessage, Text } from '../components';
import { loadFeedPage, type FeedLoader } from '../feed';
import { usePalette } from '../theme';

/** Where a feed link leads. Resources have no screen yet, so they open Discover. */
function linkRoute(link: NonNullable<FeedItem['link']>): Href {
  if (link.type === 'opportunity' || link.type === 'event') {
    return { pathname: '/opportunity/[id]', params: { id: link.id } };
  }
  if (link.type === 'project') return { pathname: '/projects/[id]', params: { id: link.id } };
  if (link.type === 'organization') {
    return { pathname: '/organizations/[id]', params: { id: link.id } };
  }
  return '/discover';
}

/**
 * Home: the feed with filter chips, pull to refresh, load-on-scroll and every
 * state (loading, empty, error with retry, load-more failure).
 */
export function HomeScreen({ load = loadFeedPage }: { load?: FeedLoader }) {
  const palette = usePalette();
  const router = useRouter();
  const [state, dispatch] = useReducer(feedReducer, initialFeedState);
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const request = useRef(0);

  const reload = useCallback(
    async (filter: FeedFilterKey, keepItems = false) => {
      const requestId = (request.current += 1);
      dispatch(keepItems ? { type: 'refresh', requestId } : { type: 'load', filter, requestId });
      const result = await load({ filter });
      setNow(new Date());
      dispatch(
        result.ok
          ? { type: 'loaded', requestId, page: result.page }
          : { type: 'failed', requestId },
      );
    },
    [load],
  );

  useEffect(() => {
    void reload('all');
  }, [reload]);

  const loadMore = useCallback(async () => {
    if (state.status !== 'ready' || !state.nextCursor || state.more === 'loading') return;
    const requestId = request.current;
    dispatch({ type: 'more' });
    const result = await load({ filter: state.filter, cursor: state.nextCursor });
    dispatch(
      result.ok
        ? { type: 'moreLoaded', requestId, page: result.page }
        : { type: 'moreFailed', requestId },
    );
  }, [load, state.filter, state.more, state.nextCursor, state.status]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await reload(state.filter, true);
    setRefreshing(false);
  }, [reload, state.filter]);

  const activeLabel = feedFilters.find((filter) => filter.key === state.filter)!.label;

  const header = (
    <View style={styles.header}>
      {state.demo ? (
        <View style={[styles.banner, { borderColor: palette.border }]}>
          <Text variant="small" muted>
            Demonstration content. Every person, organization and opportunity shown is fictional.
          </Text>
        </View>
      ) : null}
      <Button variant="secondary" label="Write a post" onPress={() => router.push('/post/new')} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityRole="toolbar"
        accessibilityLabel="Filter the feed"
      >
        {feedFilters.map((filter) => (
          <Chip
            key={filter.key}
            label={filter.label}
            selected={state.filter === filter.key}
            onPress={() => void reload(filter.key)}
          />
        ))}
      </ScrollView>
      {state.status === 'loading' ? <LoadingState label="Loading the feed" /> : null}
      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't load the feed"
          body="Check your connection and try again. Nothing was lost."
          action={<Button label="Try again" onPress={() => void reload(state.filter)} />}
        />
      ) : null}
      {state.status === 'empty' ? (
        <StateMessage
          title={
            state.filter === 'all'
              ? 'Nothing here yet'
              : `No ${activeLabel.toLowerCase()} right now`
          }
          body={
            state.filter === 'all'
              ? 'News, casting calls, jobs and updates will appear here as they are published.'
              : 'Try another filter, or check back soon.'
          }
          action={
            state.filter === 'all' ? undefined : (
              <Button
                variant="secondary"
                label="Show everything"
                onPress={() => void reload('all')}
              />
            )
          }
        />
      ) : null}
    </View>
  );

  const footer =
    state.status !== 'ready' ? null : (
      <View style={styles.footer}>
        {state.more === 'loading' ? <LoadingState label="Loading more" count={1} /> : null}
        {state.more === 'error' ? (
          <StateMessage
            tone="error"
            title="We couldn't load more"
            body="The items above are still here."
            action={
              <Button
                variant="secondary"
                label="Try loading more again"
                onPress={() => void loadMore()}
              />
            }
          />
        ) : null}
        {!state.nextCursor && state.more === 'idle' ? (
          <Text variant="small" muted style={styles.center}>
            You&apos;re all caught up.
          </Text>
        ) : null}
      </View>
    );

  return (
    <FlatList
      testID="home-feed"
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      data={state.status === 'ready' ? state.items : []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <FeedCard
          item={item}
          now={now}
          onOpenLink={(link) => router.push(linkRoute(link))}
          onOpen={() => router.push({ pathname: '/post/[id]', params: { id: item.id } })}
        />
      )}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={header}
      ListFooterComponent={footer ?? undefined}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.6}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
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
  center: { textAlign: 'center' },
});
