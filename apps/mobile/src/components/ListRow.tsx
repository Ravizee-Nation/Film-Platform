import Ionicons from '@expo/vector-icons/Ionicons';
import { minTouchTarget, spacing } from '@film/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Text } from './Text';

interface Props {
  label: string;
  detail?: string;
  /** When set, the row is a link and shows a chevron. */
  onPress?: () => void;
}

/** A settings-style row: label, optional detail, optional navigation. */
export function ListRow({ label, detail, onPress }: Props) {
  const palette = usePalette();
  const content = (
    <>
      <Text style={styles.label}>{label}</Text>
      {detail ? <Text muted>{detail}</Text> : null}
      {onPress ? (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={palette.textMuted}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
    </>
  );
  if (!onPress) {
    return (
      <View
        accessible
        accessibilityLabel={detail ? `${label}, ${detail}` : label}
        style={styles.row}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: minTouchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { flex: 1 },
});
