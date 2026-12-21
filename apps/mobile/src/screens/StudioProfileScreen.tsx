import {
  addToList,
  availabilityLabels,
  availabilitySchema,
  checkStudio,
  experienceLabels,
  experienceSchema,
  languageLimits,
  skillLimits,
  STUDIO_LIMITS,
  type StudioDraft,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  ChoiceField,
  DisciplineChoices,
  Heading,
  Screen,
  StudioNotice,
  StudioStatus,
  Text,
  TextField,
} from '../components';
import { sessionStudio, useStudio, type StudioStore } from '../studio';

/** A short list the member builds one entry at a time: skills, languages. */
function ListEditor({
  label,
  help,
  values,
  limits,
  onChange,
}: {
  label: string;
  help: string;
  values: string[];
  limits: { max: number; maxLength: number; noun: string };
  onChange: (values: string[], notice: string) => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const result = addToList(values, text, limits);
    if (!result.ok) return setError(result.error);
    onChange(result.list, `${result.list.at(-1)} added.`);
    setText('');
    setError('');
  };
  return (
    <View style={styles.group}>
      <TextField
        label={label}
        help={`${help} ${values.length} of ${limits.max} used.`}
        value={text}
        maxLength={limits.maxLength}
        error={error || undefined}
        onChangeText={(value) => {
          setText(value);
          setError('');
        }}
      />
      <Button variant="secondary" label={`Add ${limits.noun}`} onPress={add} />
      {values.map((value) => (
        <View key={value} style={styles.entry}>
          <Text style={styles.flex}>{value}</Text>
          <Button
            variant="secondary"
            label={`Remove ${value}`}
            onPress={() =>
              onChange(
                values.filter((existing) => existing !== value),
                `${value} removed.`,
              )
            }
          />
        </View>
      ))}
    </View>
  );
}

const options = <T extends string>(keys: readonly T[], labels: Record<T, string>) =>
  keys.map((key) => ({ key, label: labels[key] }));

export function StudioProfileScreen({ store = sessionStudio }: { store?: StudioStore }) {
  const { draft, change } = useStudio(store);
  const [notice, setNotice] = useState('');
  const set = (patch: Partial<StudioDraft>) => {
    change((current) => ({ ...current, ...patch }));
    setNotice('');
  };
  const needed = Object.values(checkStudio(draft).errors);

  return (
    <Screen testID="studio-profile" form>
      <StudioNotice />
      <StudioStatus message={notice || 'Changes are kept as you type.'} />

      {needed.length > 0 ? (
        <Card>
          <Heading level="heading">Needed before your profile can be shown</Heading>
          {needed.map((message) => (
            <Text key={message}>{message}</Text>
          ))}
        </Card>
      ) : null}

      <Card>
        <Heading level="heading">The basics</Heading>
        <TextField
          label="Name you work under"
          value={draft.name}
          maxLength={STUDIO_LIMITS.name}
          onChangeText={(name) => set({ name })}
        />
        <TextField
          label="Headline (optional)"
          help={'A few words under your name, like "Actor and voice artist".'}
          value={draft.headline}
          maxLength={STUDIO_LIMITS.headline}
          onChangeText={(headline) => set({ headline })}
        />
        <TextField
          label="City (optional)"
          help="City or region only. Never a street address."
          value={draft.location}
          maxLength={STUDIO_LIMITS.location}
          onChangeText={(location) => set({ location })}
        />
        <TextField
          label="About (optional)"
          value={draft.about}
          maxLength={STUDIO_LIMITS.about}
          multiline
          onChangeText={(about) => set({ about })}
        />
        <ChoiceField
          label="Availability"
          options={options(availabilitySchema.options, availabilityLabels)}
          value={draft.availability}
          onChange={(availability) => set({ availability })}
        />
        <ChoiceField
          label="Experience"
          options={options(experienceSchema.options, experienceLabels)}
          value={draft.experience}
          onChange={(experience) => set({ experience })}
        />
      </Card>

      <Card>
        <Heading level="heading">Disciplines</Heading>
        <DisciplineChoices draft={draft} change={change} onNotice={setNotice} />
      </Card>

      <Card>
        <Heading level="heading">Skills and languages</Heading>
        <ListEditor
          label="Skills"
          help={'Specific things you can do, like "Stage combat".'}
          values={draft.skills}
          limits={skillLimits}
          onChange={(skills, message) => {
            change((current) => ({ ...current, skills }));
            setNotice(message);
          }}
        />
        <ListEditor
          label="Languages"
          help="Languages you can work in."
          values={draft.languages}
          limits={languageLimits}
          onChange={(languages, message) => {
            change((current) => ({ ...current, languages }));
            setNotice(message);
          }}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});
