import { radii, spacing } from '@film/ui';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Card } from './Card';
import { Heading, Text } from './Text';

/** Skeleton cards in the shape of the content, announced once to screen readers. */
export function LoadingState({ label, count = 3 }: { label: string; count?: number }) {
  const palette = usePalette();
  const bar = (width: `${number}%`) => (
    <View style={[styles.bar, { width, backgroundColor: palette.border }]} />
  );
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={styles.stack}
    >
      {Array.from({ length: count }, (_, i) => (
        <Card key={i}>
          {bar('40%')}
          {bar('90%')}
          {bar('70%')}
        </Card>
      ))}
    </View>
  );
}

/** A message with an optional action: empty and error states. */
export function StateMessage({
  tone = 'neutral',
  title,
  body,
  action,
}: {
  tone?: 'neutral' | 'error';
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <View
      style={[
        styles.message,
        {
          backgroundColor: palette.surface,
          borderColor: tone === 'error' ? palette.danger : palette.border,
        },
      ]}
    >
      {/* The words are one announced element; the action stays separately focusable. */}
      <View
        accessible={tone === 'error'}
        accessibilityRole={tone === 'error' ? 'alert' : undefined}
        accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'none'}
        accessibilityLabel={tone === 'error' ? `${title}. ${body}` : undefined}
        style={styles.words}
      >
        <Heading level="heading">{title}</Heading>
        <Text muted>{body}</Text>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  bar: { height: 12, borderRadius: 6, opacity: 0.6 },
  words: { gap: spacing.sm },
  message: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm },
});
