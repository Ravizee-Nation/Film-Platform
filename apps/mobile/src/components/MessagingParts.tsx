import { spacing } from '@film/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Text } from './Text';

/** Shown first on every demonstration messaging screen: what this is and is not. */
export function DemoNotice({ text }: { text: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.banner, { borderColor: palette.border }]}>
      <Text variant="small" muted>
        {text}
      </Text>
    </View>
  );
}

/**
 * A row in the inbox or the notification list. It is a link when it leads
 * somewhere and plain text when it does not. Unread rows carry an accent edge and
 * say "unread" to screen readers.
 */
export function MessageRow({
  title,
  meta,
  lines,
  time,
  unread,
  onPress,
}: {
  title: string;
  /** Short facts read after the title: kind, verified, unread count. */
  meta: string[];
  lines: string[];
  time: string;
  unread: boolean;
  onPress?: () => void;
}) {
  const palette = usePalette();
  const label = [title, ...meta, ...lines, time].join('. ');
  const style = [
    styles.row,
    { borderColor: palette.border, backgroundColor: palette.background },
    unread && { borderLeftWidth: 4, borderLeftColor: palette.accent },
  ];
  const content = (
    <>
      <View style={styles.head}>
        <Text style={styles.title}>{title}</Text>
        <Text variant="small" muted>
          {time}
        </Text>
      </View>
      <Text variant="small">{meta.join(' · ')}</Text>
      {lines.map((line) => (
        <Text key={line} variant="small" muted>
          {line}
        </Text>
      ))}
    </>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={style}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [...style, pressed && { opacity: 0.7 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  row: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    gap: spacing.xs,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  title: { flex: 1, fontWeight: '600' },
});
