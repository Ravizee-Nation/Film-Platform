import Ionicons from '@expo/vector-icons/Ionicons';
import type { FeedItem } from '@film/contracts';
import { feedKindLabels, formatDuration, formatRelativeTime, initials } from '@film/domain';
import { radii, spacing, typography } from '@film/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Button } from './Button';
import { Pill } from './Chip';
import { Heading, Text } from './Text';

const mediaLabels = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Document',
} as const;
const mediaIcons = {
  image: 'image-outline',
  video: 'play-circle-outline',
  audio: 'musical-notes-outline',
  document: 'document-text-outline',
} as const;

export function FeedCard({
  item,
  now,
  onOpenLink,
  onOpen,
}: {
  item: FeedItem;
  now: Date;
  onOpenLink: (link: NonNullable<FeedItem['link']>) => void;
  /** Opens the item on its own screen. Leave out on that screen itself. */
  onOpen?: () => void;
}) {
  const palette = usePalette();
  const squared = item.author.type !== 'member';
  return (
    <View
      testID={`feed-item-${item.id}`}
      style={[
        styles.card,
        {
          borderColor: palette.border,
          backgroundColor: item.pinned ? palette.surface : palette.background,
        },
      ]}
    >
      <View style={styles.head}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: item.author.type === 'agency' ? palette.text : palette.textMuted },
            squared && { borderRadius: radii.md },
          ]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={[typography.small, styles.avatarText, { color: palette.background }]}>
            {initials(item.author.name)}
          </Text>
        </View>
        <View style={styles.who}>
          <Text style={styles.author}>
            {item.author.name}
            {item.author.verified ? (
              <Text style={[typography.caption, { color: palette.accent }]}> ✓ Verified</Text>
            ) : null}
          </Text>
          <Text variant="small" muted>
            {item.author.headline ? `${item.author.headline} · ` : ''}
            {formatRelativeTime(item.publishedAt, now)}
          </Text>
        </View>
      </View>
      <View style={styles.row}>
        <Pill label={`${item.pinned ? 'Pinned · ' : ''}${feedKindLabels[item.kind]}`} />
      </View>
      {item.title ? <Heading level="heading">{item.title}</Heading> : null}
      <Text>{item.body}</Text>
      {item.media ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={item.media.alt}
          style={[
            styles.media,
            { borderColor: palette.border, backgroundColor: palette.surface },
            (item.media.kind === 'audio' || item.media.kind === 'document') && styles.mediaShort,
          ]}
        >
          <Ionicons name={mediaIcons[item.media.kind]} size={28} color={palette.textMuted} />
          <Text variant="small" muted>
            {mediaLabels[item.media.kind]}
            {item.media.length && item.media.kind !== 'document'
              ? ` · ${formatDuration(item.media.length)}`
              : ''}
          </Text>
        </View>
      ) : null}
      {item.facts.length > 0 ? (
        <View style={styles.row}>
          {item.facts.map((fact) => (
            <Pill key={fact} label={fact} />
          ))}
        </View>
      ) : null}
      {onOpen ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${item.stats.applause} applause, ${item.stats.comments} comments. Open ${item.title ?? `this post from ${item.author.name}`}`}
          onPress={onOpen}
          style={styles.open}
        >
          <Text variant="small" muted>
            {item.stats.applause} applause ·{' '}
            <Text variant="small" style={{ color: palette.accent }}>
              {item.stats.comments} comments
            </Text>
          </Text>
        </Pressable>
      ) : (
        <Text variant="small" muted>
          {item.stats.applause} applause · {item.stats.comments} comments
        </Text>
      )}
      {item.link ? (
        <Button
          variant="secondary"
          label={item.link.label}
          onPress={() => onOpenLink(item.link!)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  open: { minHeight: 44, justifyContent: 'center' },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  head: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '700' },
  who: { flex: 1 },
  author: { fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  media: {
    minHeight: 150,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  mediaShort: { minHeight: 64, flexDirection: 'row' },
});
