import { spacing } from '@film/ui';
import { StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Text } from './Text';

/** Shown at the top of every Creator Studio screen: what this draft is and is not. */
export function StudioNotice() {
  const palette = usePalette();
  return (
    <View style={[styles.banner, { borderColor: palette.border }]}>
      <Text variant="small" muted>
        This is a draft in this app. Nothing is published, uploaded or sent to the platform, and it
        is kept only while the app stays open. Saving to your account opens with member accounts.
      </Text>
    </View>
  );
}

/** A short confirmation of the last change, read out by screen readers. */
export function StudioStatus({ message }: { message: string }) {
  return (
    <Text variant="small" muted accessibilityLiveRegion="polite" testID="studio-status">
      {message}
    </Text>
  );
}

/** The problems stopping an entry from being added, announced as soon as they appear. */
export function ErrorSummary({ errors }: { errors: Record<string, string> }) {
  const palette = usePalette();
  const messages = Object.values(errors);
  if (messages.length === 0) return null;
  const title =
    messages.length === 1
      ? 'One thing needs attention'
      : `${messages.length} things need attention`;
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      accessibilityLabel={`${title}. ${messages.join(' ')}`}
      style={[styles.errors, { borderColor: palette.danger }]}
    >
      <Text style={styles.strong}>{title}</Text>
      {messages.map((message) => (
        <Text key={message} variant="small" style={{ color: palette.danger }}>
          {message}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  errors: { borderWidth: 2, borderRadius: 8, padding: spacing.md, gap: spacing.xs },
  strong: { fontWeight: '600' },
});
