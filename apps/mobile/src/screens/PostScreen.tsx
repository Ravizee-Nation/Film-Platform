import type { FeedItem, FeedItemDetail } from '@film/contracts';
import { commentsLine, formatRelativeTime, isArticle } from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, FeedCard, Heading, LoadingState, Screen, StateMessage, Text } from '../components';
import { loadFeedItem, type FeedItemLoader } from '../feed';
import { usePalette } from '../theme';

type State =
  | { status: 'loading' }
  | { status: 'ready'; detail: FeedItemDetail; now: Date }
  | { status: 'not_found' }
  | { status: 'unavailable' };

/** One feed item with its latest comments. Read-only until member accounts exist. */
export function PostScreen({
  id,
  load = loadFeedItem,
  onBack,
  onOpenLink,
}: {
  id: string;
  load?: FeedItemLoader;
  onBack: () => void;
  onOpenLink: (link: NonNullable<FeedItem['link']>) => void;
}) {
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });

  const fetchItem = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await load(id);
    setState(
      result.ok
        ? { status: 'ready', detail: result.detail, now: new Date() }
        : { status: result.reason },
    );
  }, [id, load]);

  useEffect(() => {
    void fetchItem();
  }, [fetchItem]);

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading post" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This post isn't available"
          body="It may have been removed."
          action={<Button variant="secondary" label="Back to Home" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this post"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void fetchItem()} />}
        />
      </Screen>
    );
  }

  const { item, comments } = state.detail;
  const note = [styles.banner, { borderColor: palette.border }];
  return (
    <Screen testID="post">
      {item.synthetic ? (
        <View style={note}>
          <Text variant="small" muted>
            Demonstration {isArticle(item.kind) ? 'article' : 'post'}. The people, organizations and
            comments here are fictional.
          </Text>
        </View>
      ) : null}
      <FeedCard item={item} now={state.now} onOpenLink={onOpenLink} />
      <View style={styles.comments}>
        <Heading level="heading">Comments</Heading>
        <Text variant="small" muted>
          {commentsLine(comments.length, item.stats.comments)}
        </Text>
        {comments.map((comment) => (
          <View key={comment.id} testID={`comment-${comment.id}`} style={styles.comment}>
            <Text style={styles.author}>
              {comment.author.name}
              <Text variant="small" muted>
                {' '}
                · {formatRelativeTime(comment.postedAt, state.now)}
              </Text>
            </Text>
            <Text>{comment.body}</Text>
          </View>
        ))}
      </View>
      <View style={note}>
        <Text variant="small" muted>
          Commenting, applause and reporting open with member accounts. Nothing can be posted here
          yet.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  comments: { gap: spacing.sm },
  comment: { gap: spacing.xs },
  author: { fontWeight: '600' },
});
