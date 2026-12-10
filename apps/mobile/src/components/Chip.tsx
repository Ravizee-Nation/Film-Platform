import { radii, spacing, typography } from '@film/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePalette } from '../theme';

/** A selectable filter chip (44pt tall). */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: palette.accent, borderColor: palette.accent }
          : { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.label, { color: selected ? palette.onAccent : palette.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A small non-interactive label: kind, fact or status. */
export function Pill({ label }: { label: string }) {
  const palette = usePalette();
  return (
    <View
      style={[styles.pill, { borderColor: palette.border, backgroundColor: palette.background }]}
    >
      <Text style={[typography.caption, styles.pillLabel, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  label: { ...typography.small, fontWeight: '600' },
  pill: { borderWidth: 1, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 2 },
  pillLabel: { fontWeight: '600' },
});
