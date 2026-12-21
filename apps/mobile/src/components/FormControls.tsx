import Ionicons from '@expo/vector-icons/Ionicons';
import { minTouchTarget, radii, spacing, typography } from '@film/ui';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { usePalette } from '../theme';
import { Text } from './Text';

/** A labelled checkbox row at least 48 points tall. The whole row toggles it. */
export function CheckRow({
  label,
  detail,
  checked,
  error,
  disabled = false,
  onChange,
}: {
  label: string;
  /** Guidance read after the label. */
  detail?: string;
  checked: boolean;
  error?: string;
  /** Shown but not changeable, for example when a limit is reached. */
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.group}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={label}
        accessibilityHint={[detail, error].filter(Boolean).join(' ') || undefined}
        disabled={disabled}
        onPress={() => onChange(!checked)}
        style={[styles.checkRow, disabled && styles.disabled]}
      >
        <Ionicons
          name={checked ? 'checkbox' : 'square-outline'}
          size={26}
          color={error ? palette.danger : checked ? palette.accent : palette.textMuted}
        />
        <View style={styles.flex}>
          <Text>{label}</Text>
          {detail ? (
            <Text variant="small" muted>
              {detail}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {error ? <ErrorText message={error} /> : null}
    </View>
  );
}

/** A yes/no question as a radio group. */
export function YesNoField({
  label,
  help,
  value,
  error,
  onChange,
}: {
  label: string;
  help?: string;
  value: string;
  error?: string;
  onChange: (value: 'yes' | 'no') => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      {help ? (
        <Text variant="small" muted>
          {help}
        </Text>
      ) : null}
      <View style={styles.options}>
        {(['yes', 'no'] as const).map((option) => {
          const selected = value === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${option === 'yes' ? 'Yes' : 'No'}, ${label}`}
              onPress={() => onChange(option)}
              style={[
                styles.option,
                {
                  borderColor: selected ? palette.accent : error ? palette.danger : palette.border,
                  backgroundColor: selected ? palette.accent : palette.background,
                },
              ]}
            >
              <Text style={[styles.label, { color: selected ? palette.onAccent : palette.text }]}>
                {option === 'yes' ? 'Yes' : 'No'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <ErrorText message={error} /> : null}
    </View>
  );
}

/** A labelled text box with a character count and an inline error. */
export function TextField({
  label,
  help,
  value,
  maxLength,
  multiline = false,
  numeric = false,
  error,
  onChangeText,
}: {
  label: string;
  help?: string;
  value: string;
  maxLength: number;
  multiline?: boolean;
  /** Shows the number keyboard. */
  numeric?: boolean;
  error?: string;
  onChangeText: (text: string) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      {help ? (
        <Text variant="small" muted>
          {help}
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={[help, error].filter(Boolean).join(' ') || undefined}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        maxLength={maxLength}
        keyboardType={numeric ? 'number-pad' : 'default'}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: palette.text,
            backgroundColor: palette.background,
            borderColor: error ? palette.danger : palette.textMuted,
            borderWidth: error ? 2 : 1,
          },
        ]}
      />
      <Text variant="small" muted>
        {value.trim().length} of {maxLength} characters
      </Text>
      {error ? <ErrorText message={error} /> : null}
    </View>
  );
}

/** One choice from a short list, as a radio group of 44pt-plus buttons. */
export function ChoiceField<T extends string>({
  label,
  help,
  options,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  options: readonly { key: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      {help ? (
        <Text variant="small" muted>
          {help}
        </Text>
      ) : null}
      <View style={styles.choices}>
        {options.map((option) => {
          const selected = value === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${option.label}, ${label}`}
              onPress={() => onChange(option.key)}
              style={[
                styles.choice,
                {
                  borderColor: selected ? palette.accent : palette.border,
                  backgroundColor: selected ? palette.accent : palette.background,
                },
              ]}
            >
              <Text
                variant="small"
                style={[styles.strong, { color: selected ? palette.onAccent : palette.text }]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ErrorText({ message }: { message: string }) {
  const palette = usePalette();
  return (
    <Text variant="small" style={[styles.error, { color: palette.danger }]}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.xs },
  flex: { flex: 1 },
  label: { ...typography.body, fontWeight: '600' },
  checkRow: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  options: { flexDirection: 'row', gap: spacing.md },
  option: {
    minHeight: minTouchTarget,
    minWidth: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
  },
  input: {
    minHeight: minTouchTarget,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    lineHeight: undefined,
  },
  multiline: { minHeight: 120 },
  error: { fontWeight: '600' },
  strong: { fontWeight: '600' },
  disabled: { opacity: 0.5 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
  },
});
