import { spacing } from '@film/ui';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { usePalette } from '../theme';

/** A scrolling page with the theme background and standard padding. */
export function Screen({
  children,
  testID,
  form = false,
}: {
  children: ReactNode;
  testID?: string;
  /** Keeps fields and buttons usable while the keyboard is open. */
  form?: boolean;
}) {
  const palette = usePalette();
  return (
    <ScrollView
      testID={testID}
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps={form ? 'handled' : undefined}
      keyboardDismissMode={form ? 'interactive' : undefined}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
});
