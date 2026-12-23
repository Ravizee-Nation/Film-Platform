import {
  checkStudio,
  emptyStudio,
  parseStoredStudio,
  studioHasContent,
  visibilityCounts,
  visibilityLevels,
  type StudioSectionKey,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Heading,
  ListRow,
  Screen,
  StudioNotice,
  StudioStatus,
  Text,
} from '../components';
import {
  loadSampleStudio,
  sessionStudio,
  useStudio,
  type SampleLoader,
  type StudioStore,
} from '../studio';
import { usePalette } from '../theme';

export type StudioDestination = StudioSectionKey | 'preview' | 'sharing' | 'projects';
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Creator Studio overview: progress, the four editors, and who can see the member's work. */
export function StudioScreen({
  store = sessionStudio,
  loadSample = loadSampleStudio,
  onOpen,
}: {
  store?: StudioStore;
  loadSample?: SampleLoader;
  onOpen: (destination: StudioDestination) => void;
}) {
  const palette = usePalette();
  const { draft, change } = useStudio(store);
  const [sample, setSample] = useState<'idle' | 'loading' | 'unavailable' | 'not_found'>('idle');
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState('');

  const useSample = async () => {
    setSample('loading');
    setNotice('');
    const result = await loadSample();
    if (!result.ok) return setSample(result.reason);
    // The sample is checked like any stored draft before it is used.
    const studio = parseStoredStudio(result.studio);
    if (!studioHasContent(studio)) return setSample('unavailable');
    change(studio);
    setSample('idle');
    setNotice('Sample studio loaded. Everything in it is fictional.');
  };

  if (!studioHasContent(draft)) {
    return (
      <Screen testID="studio-empty">
        <StudioNotice />
        <Card>
          <Heading level="heading">Your studio is empty</Heading>
          <Text muted>
            Start with your name and the disciplines you work in. You can add credits, portfolio
            items and written works afterwards, and choose who may see each one.
          </Text>
          <Button label="Start your profile" onPress={() => onOpen('profile')} />
          <Button
            variant="secondary"
            label={sample === 'loading' ? 'Loading the sample…' : 'Load a sample studio'}
            disabled={sample === 'loading'}
            accessibilityHint="Fills the studio with a fictional screenwriter's work."
            onPress={() => void useSample()}
          />
          {sample === 'unavailable' || sample === 'not_found' ? (
            <Text
              variant="small"
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              style={[styles.strong, { color: palette.danger }]}
            >
              {sample === 'unavailable'
                ? "We couldn't load the sample. Check your connection and try again."
                : 'Sample content is switched off here.'}
            </Text>
          ) : null}
        </Card>
        <StudioStatus message={notice} />
      </Screen>
    );
  }

  const check = checkStudio(draft);
  const counts = visibilityCounts(draft);
  const toDo = check.steps.filter((step) => !step.done);
  const clear = () => {
    change(emptyStudio());
    setConfirmClear(false);
    setNotice('Studio cleared.');
  };

  return (
    <Screen testID="studio-overview">
      <StudioNotice />
      {draft.sample ? (
        <Text variant="small" muted>
          Sample studio. {draft.name} is fictional. Edit anything to see how the studio works.
        </Text>
      ) : null}
      <StudioStatus message={notice} />

      <Card>
        <Heading level="heading">Profile strength</Heading>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Profile strength"
          accessibilityValue={{
            min: 0,
            max: check.total,
            now: check.done,
            text: `${check.percent}%, ${check.done} of ${check.total} steps done`,
          }}
          style={styles.strength}
        >
          <View style={[styles.track, { backgroundColor: palette.border }]}>
            <View
              style={[styles.fill, { backgroundColor: palette.accent, width: `${check.percent}%` }]}
            />
          </View>
          <Text style={styles.strong}>{check.percent}%</Text>
        </View>
        <Text variant="small" muted>
          {check.done} of {check.total} steps done
        </Text>
        {toDo.length === 0 ? <Text>Every step is done.</Text> : null}
        {toDo.map((step) => (
          <ListRow
            key={step.key}
            label={step.label}
            detail={step.required ? 'Needed' : undefined}
            onPress={() => onOpen(step.section)}
          />
        ))}
        {check.ready ? (
          <Button
            variant="secondary"
            label="See your profile as a visitor would"
            onPress={() => onOpen('preview')}
          />
        ) : (
          <Text variant="small" muted>
            Your profile can be previewed once the steps marked Needed are done.
          </Text>
        )}
      </Card>

      <Card>
        <Heading level="heading">Your studio</Heading>
        <ListRow
          label="Profile"
          detail={`${count(draft.disciplines.length, 'discipline', 'disciplines')}, ${count(draft.skills.length, 'skill', 'skills')}`}
          onPress={() => onOpen('profile')}
        />
        <ListRow
          label="Credits"
          detail={count(draft.credits.length, 'credit', 'credits')}
          onPress={() => onOpen('credits')}
        />
        <ListRow
          label="Portfolio"
          detail={count(draft.portfolio.length, 'item', 'items')}
          onPress={() => onOpen('portfolio')}
        />
        <ListRow
          label="Written works"
          detail={count(draft.works.length, 'work', 'works')}
          onPress={() => onOpen('works')}
        />
        <ListRow
          label="Projects"
          detail="What you are developing, who is on it and what it needs"
          onPress={() => onOpen('projects')}
        />
        <ListRow
          label="Sharing"
          detail="Who can open your work, and who has asked"
          onPress={() => onOpen('sharing')}
        />
      </Card>

      <Card>
        <Heading level="heading">Who can see your work</Heading>
        <Text variant="small" muted>
          Portfolio items and written works, counted by the visibility you chose. New items start as
          Only me.
        </Text>
        {visibilityLevels.map((level) => (
          <View
            key={level.key}
            accessible
            accessibilityLabel={`${level.label}: ${count(counts[level.key], 'item', 'items')}. ${level.description}`}
            style={styles.level}
          >
            <Text style={styles.strong}>
              {level.label}: {count(counts[level.key], 'item', 'items')}
            </Text>
            <Text variant="small" muted>
              {level.description}
            </Text>
          </View>
        ))}
      </Card>

      <Card>
        <Heading level="heading">Clear this studio</Heading>
        <Text variant="small" muted>
          Removes the draft from this app. There is no copy anywhere else, so this cannot be undone.
        </Text>
        {confirmClear ? (
          <>
            <Button label="Yes, clear everything" onPress={clear} />
            <Button
              variant="secondary"
              label="Keep my studio"
              onPress={() => setConfirmClear(false)}
            />
          </>
        ) : (
          <Button variant="secondary" label="Clear studio" onPress={() => setConfirmClear(true)} />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: '600' },
  strength: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  track: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  level: { gap: 2 },
});
