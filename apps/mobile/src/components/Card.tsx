import { radii, spacing } from '@film/ui';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';

export function Card({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.sm,
  },
});
