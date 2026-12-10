import Ionicons from '@expo/vector-icons/Ionicons';
import { minTouchTarget, radii, spacing, typography } from '@film/ui';
import { StyleSheet, TextInput, View } from 'react-native';
import { usePalette } from '../theme';

/** A labelled search box that submits from the keyboard's Search key. */
export function SearchField({
  label,
  value,
  onChangeText,
  onSubmit,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
}) {
  const palette = usePalette();
  return (
    <View
      style={[styles.box, { borderColor: palette.textMuted, backgroundColor: palette.background }]}
    >
      <Ionicons
        name="search"
        size={20}
        color={palette.textMuted}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={palette.textMuted}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={80}
        clearButtonMode="while-editing"
        style={[styles.input, { color: palette.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  input: { flex: 1, ...typography.body, lineHeight: undefined, paddingVertical: spacing.sm },
});
