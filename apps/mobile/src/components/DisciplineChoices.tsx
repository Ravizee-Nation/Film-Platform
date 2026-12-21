import {
  disciplineGroups,
  disciplineLabel,
  disciplines,
  setPrimaryDiscipline,
  STUDIO_LIMITS,
  toggleDiscipline,
  type StudioDraft,
} from '@film/domain';
import { spacing } from '@film/ui';
import { StyleSheet, View } from 'react-native';
import { CheckRow, ChoiceField } from './FormControls';
import { Text } from './Text';

type Change = (next: (current: StudioDraft) => StudioDraft) => void;

/**
 * Choose every discipline you work in, then which one is primary. Used by the
 * studio's profile editor and by onboarding, so both follow the same rules.
 */
export function DisciplineChoices({
  draft,
  change,
  onNotice = () => {},
}: {
  draft: StudioDraft;
  change: Change;
  onNotice?: (message: string) => void;
}) {
  const atLimit = draft.disciplines.length >= STUDIO_LIMITS.disciplines;
  return (
    <View style={styles.group}>
      <Text variant="small" muted>
        Choose every discipline you work in, up to {STUDIO_LIMITS.disciplines}.{' '}
        {draft.disciplines.length} of {STUDIO_LIMITS.disciplines} chosen.
        {atLimit ? ' Remove one to choose another.' : ''}
      </Text>
      {disciplineGroups.map((group) => (
        <View key={group.key} style={styles.group}>
          <Text accessibilityRole="header" style={styles.strong}>
            {group.label}
          </Text>
          {disciplines
            .filter((discipline) => discipline.group === group.key)
            .map((discipline) => {
              const chosen = draft.disciplines.includes(discipline.key);
              return (
                <CheckRow
                  key={discipline.key}
                  label={discipline.label}
                  checked={chosen}
                  disabled={!chosen && atLimit}
                  onChange={() => {
                    change((current) => toggleDiscipline(current, discipline.key));
                    onNotice('');
                  }}
                />
              );
            })}
        </View>
      ))}
      {draft.disciplines.length > 1 ? (
        <ChoiceField
          label="Primary discipline"
          help="Shown first on your profile and in search results."
          options={draft.disciplines.map((key) => ({ key, label: disciplineLabel(key) }))}
          value={draft.primaryDiscipline}
          onChange={(key) => {
            change((current) => setPrimaryDiscipline(current, key));
            onNotice(`${disciplineLabel(key)} is now your primary discipline.`);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  strong: { fontWeight: '600' },
});
