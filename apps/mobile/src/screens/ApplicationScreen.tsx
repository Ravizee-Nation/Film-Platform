import type { OpportunityDetail } from '@film/contracts';
import {
  APPLICATION_NOTE_MAX,
  checkDraft,
  draftHasContent,
  emptyDraft,
  formatDate,
  formatDeadline,
  materialField,
  needsRightsConfirmation,
  NOTE_FIELD,
  questionField,
  RIGHTS_FIELD,
  type ApplicationDraft,
} from '@film/domain';
import { radii, spacing } from '@film/ui';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  CheckRow,
  Heading,
  LoadingState,
  StateMessage,
  Text,
  TextField,
  YesNoField,
} from '../components';
import {
  loadOpportunity,
  sessionDrafts,
  type DraftStore,
  type OpportunityDetailLoader,
} from '../opportunities';
import { usePalette } from '../theme';
import { useOpportunity } from './useOpportunity';

/**
 * Prepares an application as a draft. It never sends anything: sending needs member
 * accounts, so the screen says so and offers no send button.
 */
export function ApplicationScreen({
  id,
  load = loadOpportunity,
  drafts = sessionDrafts,
  onBack,
}: {
  id: string;
  load?: OpportunityDetailLoader;
  drafts?: DraftStore;
  onBack: () => void;
}) {
  const palette = usePalette();
  const { state, reload } = useOpportunity(id, load);
  const page = { backgroundColor: palette.background };

  if (state.status !== 'ready' || state.opportunity.status === 'closed') {
    const rsvp = state.status === 'ready' && state.opportunity.applyMode === 'rsvp';
    return (
      <ScrollView style={page} contentContainerStyle={styles.content}>
        {state.status === 'loading' ? <LoadingState label="Loading" count={2} /> : null}
        {state.status === 'not_found' ? (
          <StateMessage
            title="This opportunity isn't available"
            body="It may have been removed by the organization that posted it."
            action={<Button variant="secondary" label="Go back" onPress={onBack} />}
          />
        ) : null}
        {state.status === 'unavailable' ? (
          <StateMessage
            tone="error"
            title="We couldn't load this opportunity"
            body="Check your connection and try again. Your draft is safe while the app stays open."
            action={<Button label="Try again" onPress={() => void reload()} />}
          />
        ) : null}
        {state.status === 'ready' ? (
          <StateMessage
            title="This listing has closed"
            body={`It stopped taking ${rsvp ? 'requests' : 'applications'} on ${formatDate(state.opportunity.deadline!)}.`}
            action={<Button variant="secondary" label="Go back" onPress={onBack} />}
          />
        ) : null}
      </ScrollView>
    );
  }
  return <ApplicationForm opportunity={state.opportunity} drafts={drafts} />;
}

function ApplicationForm({
  opportunity,
  drafts,
}: {
  opportunity: OpportunityDetail;
  drafts: DraftStore;
}) {
  const palette = usePalette();
  const rsvp = opportunity.applyMode === 'rsvp';
  const noun = rsvp ? 'request' : 'application';
  const stored = drafts.read(opportunity.id);
  const [draft, setDraft] = useState<ApplicationDraft>(() => stored ?? emptyDraft(opportunity.id));
  const [restored] = useState(() => stored !== undefined && draftHasContent(stored));
  const [checked, setChecked] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (draftHasContent(draft)) drafts.write(opportunity.id, draft);
    else drafts.clear(opportunity.id);
  }, [draft, drafts, opportunity.id]);

  const check = checkDraft(opportunity, draft);
  const errors = checked ? check.errors : {};
  const errorCount = Object.keys(errors).length;
  const update = (change: Partial<ApplicationDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setNotice('');
  };
  const clear = () => {
    drafts.clear(opportunity.id);
    setDraft(emptyDraft(opportunity.id));
    setChecked(false);
    setConfirmClear(false);
    setNotice('Draft cleared.');
  };
  const progress =
    check.total === 0
      ? 'Nothing is required for this request.'
      : `${check.done} of ${check.total} required items done.`;

  return (
    // The scroll view keeps fields reachable above the keyboard on both platforms.
    <ScrollView
      testID="application-form"
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.tight}>
        <Heading>{rsvp ? 'Request a place' : 'Your application'}</Heading>
        <Text muted>
          {opportunity.title} · {opportunity.organization.name}
        </Text>
        <Text variant="small">{formatDeadline(opportunity.deadline, new Date())}</Text>
      </View>

      <View style={[styles.banner, { borderColor: palette.border }]}>
        <Text variant="small" muted>
          This is a draft on this phone. Nothing is sent to {opportunity.organization.name} or to
          the platform. It is kept while the app is open; sending and saved drafts open with member
          accounts.
        </Text>
      </View>

      {restored ? (
        <Text variant="small" muted accessibilityLiveRegion="polite">
          We restored the draft you started earlier.
        </Text>
      ) : null}

      {opportunity.materials.length > 0 ? (
        <Card>
          <Heading level="heading">What to prepare</Heading>
          <Text variant="small" muted>
            Files are attached from your Creator Studio once accounts are live. For now, tick what
            you have ready.
          </Text>
          {opportunity.materials.map((material) => (
            <CheckRow
              key={material.key}
              label={`${material.label} (${material.required ? 'required' : 'optional'})`}
              detail={material.note}
              checked={draft.materialsReady[material.key] === true}
              error={errors[materialField(material.key)]}
              onChange={(ready) =>
                update({ materialsReady: { ...draft.materialsReady, [material.key]: ready } })
              }
            />
          ))}
        </Card>
      ) : null}

      {opportunity.questions.length > 0 ? (
        <Card>
          <Heading level="heading">Questions from {opportunity.organization.name}</Heading>
          {opportunity.questions.map((question) => {
            const label = `${question.label}${question.required ? '' : ' (optional)'}`;
            const value = draft.answers[question.key] ?? '';
            const error = errors[questionField(question.key)];
            const answer = (text: string) =>
              update({ answers: { ...draft.answers, [question.key]: text } });
            return question.type === 'yes_no' ? (
              <YesNoField
                key={question.key}
                label={label}
                help={question.help}
                value={value}
                error={error}
                onChange={answer}
              />
            ) : (
              <TextField
                key={question.key}
                label={label}
                help={question.help}
                value={value}
                maxLength={question.maxLength}
                multiline={question.type === 'long_text'}
                error={error}
                onChangeText={answer}
              />
            );
          })}
        </Card>
      ) : null}

      <Card>
        <TextField
          label="Note to the reviewer (optional)"
          value={draft.note}
          maxLength={APPLICATION_NOTE_MAX}
          multiline
          error={errors[NOTE_FIELD]}
          onChangeText={(note) => update({ note })}
        />
      </Card>

      <Card>
        <Heading level="heading">How your work is treated</Heading>
        <Text>{opportunity.rightsNotice}</Text>
        <Text variant="small" muted>
          {opportunity.reviewedBy}
        </Text>
        {needsRightsConfirmation(opportunity) ? (
          <CheckRow
            label="This is my own work, or I have the right to submit it, and I have read how it will be used."
            checked={draft.rightsConfirmed}
            error={errors[RIGHTS_FIELD]}
            onChange={(rightsConfirmed) => update({ rightsConfirmed })}
          />
        ) : null}
      </Card>

      <Text variant="small" accessibilityLiveRegion="polite">
        {progress}
        {notice ? ` ${notice}` : ''}
      </Text>

      {checked && errorCount > 0 ? (
        <View
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessibilityLabel={`${errorCount === 1 ? 'One thing needs' : `${errorCount} things need`} attention. ${Object.values(errors).join(' ')}`}
          style={[
            styles.outcome,
            { borderColor: palette.danger, backgroundColor: palette.surface },
          ]}
        >
          <Heading level="heading">
            {errorCount === 1 ? 'One thing needs attention' : `${errorCount} things need attention`}
          </Heading>
          <Text muted>Each one is marked above.</Text>
        </View>
      ) : null}

      {checked && check.complete ? (
        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Your draft is complete. Nothing has been sent.`}
          style={[
            styles.outcome,
            { borderColor: palette.success, backgroundColor: palette.surface },
          ]}
        >
          <Heading level="heading">Your draft is complete</Heading>
          <Text>
            Nothing has been sent. When member accounts open you will be able to attach your files
            and send this {noun} to {opportunity.organization.name}.
          </Text>
        </View>
      ) : null}

      <Button label={`Check my ${noun}`} onPress={() => setChecked(true)} />
      {confirmClear ? (
        <View style={styles.tight}>
          <Text>Clear everything you entered?</Text>
          <Button variant="secondary" label="Yes, clear it" onPress={clear} />
          <Button
            variant="secondary"
            label="Keep my draft"
            onPress={() => setConfirmClear(false)}
          />
        </View>
      ) : draftHasContent(draft) ? (
        <Button variant="secondary" label="Clear draft" onPress={() => setConfirmClear(true)} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  tight: { gap: spacing.sm },
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  outcome: { borderWidth: 2, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm },
});
