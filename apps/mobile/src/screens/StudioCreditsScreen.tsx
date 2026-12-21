import { checkCredit, nextEntryId, STUDIO_LIMITS, type CreditInput } from '@film/domain';
import { spacing } from '@film/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  ErrorSummary,
  Heading,
  Screen,
  StudioNotice,
  StudioStatus,
  Text,
  TextField,
} from '../components';
import { sessionStudio, useStudio, type StudioStore } from '../studio';

const blank: CreditInput = { title: '', role: '', year: '', format: '' };

export function StudioCreditsScreen({
  store = sessionStudio,
  currentYear = new Date().getFullYear(),
}: {
  store?: StudioStore;
  currentYear?: number;
}) {
  const { draft, change } = useStudio(store);
  const [input, setInput] = useState<CreditInput>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const credits = [...draft.credits].sort((a, b) => b.year - a.year);
  const full = draft.credits.length >= STUDIO_LIMITS.credits;

  const add = () => {
    const result = checkCredit(input, currentYear);
    if (!result.ok) {
      setErrors(result.errors);
      setNotice('');
      return;
    }
    change((current) => ({
      ...current,
      credits: [
        ...current.credits,
        { id: nextEntryId(current.credits, 'credit'), ...result.value },
      ],
    }));
    setInput(blank);
    setErrors({});
    setNotice(`${result.value.title} added.`);
  };

  return (
    <Screen testID="studio-credits" form>
      <StudioNotice />
      <StudioStatus message={notice} />
      <Card>
        <Heading level="heading">Your credits</Heading>
        {credits.length === 0 ? (
          <Text muted>
            No credits yet. Add productions you have worked on: films, series, theatre, music,
            commercials, student and community work all count.
          </Text>
        ) : null}
        {credits.map((credit) => (
          <View key={credit.id} style={styles.entry}>
            <View
              accessible
              accessibilityLabel={`${credit.title}, ${credit.role}, ${credit.year}${credit.format ? `, ${credit.format}` : ''}`}
              style={styles.flex}
            >
              <Text style={styles.strong}>{credit.title}</Text>
              <Text variant="small" muted>
                {credit.role} · {credit.year}
                {credit.format ? ` · ${credit.format}` : ''}
              </Text>
            </View>
            <Button
              variant="secondary"
              label={`Remove ${credit.title}`}
              onPress={() => {
                change((current) => ({
                  ...current,
                  credits: current.credits.filter((existing) => existing.id !== credit.id),
                }));
                setNotice(`${credit.title} removed.`);
              }}
            />
          </View>
        ))}
      </Card>

      {full ? (
        <Card>
          <Text muted>
            You have reached the limit of {STUDIO_LIMITS.credits} credits. Remove one to add
            another.
          </Text>
        </Card>
      ) : (
        <Card>
          <Heading level="heading">Add a credit</Heading>
          <ErrorSummary errors={errors} />
          <TextField
            label="Production title"
            value={input.title}
            maxLength={STUDIO_LIMITS.creditTitle}
            error={errors.title}
            onChangeText={(title) => setInput({ ...input, title })}
          />
          <TextField
            label="Your role"
            value={input.role}
            maxLength={STUDIO_LIMITS.creditRole}
            error={errors.role}
            onChangeText={(role) => setInput({ ...input, role })}
          />
          <TextField
            label="Year"
            value={input.year}
            maxLength={4}
            numeric
            error={errors.year}
            onChangeText={(year) => setInput({ ...input, year })}
          />
          <TextField
            label="Format (optional)"
            help="For example: feature film, series, short film, stage play."
            value={input.format}
            maxLength={STUDIO_LIMITS.creditFormat}
            error={errors.format}
            onChangeText={(format) => setInput({ ...input, format })}
          />
          <Button label="Add credit" onPress={add} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
});
