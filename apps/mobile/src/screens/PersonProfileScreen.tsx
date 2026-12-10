import Ionicons from '@expo/vector-icons/Ionicons';
import type { PersonProfile } from '@film/contracts';
import { availabilityLabels, disciplineLabel, experienceLabels, initials } from '@film/domain';
import { radii, spacing, typography } from '@film/ui';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Heading,
  LoadingState,
  Pill,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadPersonProfile, type ProfileLoader } from '../directory';
import { usePalette } from '../theme';

type State =
  | { status: 'loading' }
  | { status: 'ready'; profile: PersonProfile }
  | { status: 'not_found' }
  | { status: 'unavailable' };

const mediaIcons = {
  image: 'image-outline',
  video: 'play-circle-outline',
  audio: 'musical-notes-outline',
  document: 'document-text-outline',
} as const;
const mediaLabels = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Document',
} as const;

/** A public profile: public portfolio items only, with a count of restricted ones. */
export function PersonProfileScreen({
  id,
  load = loadPersonProfile,
  onBack,
}: {
  id: string;
  load?: ProfileLoader;
  onBack: () => void;
}) {
  const palette = usePalette();
  const [state, setState] = useState<State>({ status: 'loading' });

  const fetchProfile = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await load(id);
    setState(
      result.ok
        ? { status: 'ready', profile: result.profile }
        : result.reason === 'not_found'
          ? { status: 'not_found' }
          : { status: 'unavailable' },
    );
  }, [id, load]);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading profile" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This profile isn't available"
          body="It may have been removed or made private."
          action={<Button variant="secondary" label="Back to Discover" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this profile"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void fetchProfile()} />}
        />
      </Screen>
    );
  }

  const person = state.profile;
  const others = person.disciplines.filter((key) => key !== person.primaryDiscipline);
  return (
    <Screen testID="person-profile">
      {person.synthetic ? (
        <View style={[styles.banner, { borderColor: palette.border }]}>
          <Text variant="small" muted>
            Demonstration profile. This person is fictional.
          </Text>
        </View>
      ) : null}
      <Card>
        <View style={styles.head}>
          <View
            style={[styles.avatar, { backgroundColor: palette.textMuted }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={[typography.title, { color: palette.background }]}>
              {initials(person.name)}
            </Text>
          </View>
          <View style={styles.who}>
            <Heading level="title">{person.name}</Heading>
            {person.verified ? (
              <Text style={[typography.small, { color: palette.accent }]}>✓ Verified</Text>
            ) : null}
            <Text muted>
              {person.headline} · {person.location}
            </Text>
          </View>
        </View>
        <View style={styles.row} accessibilityLabel="Disciplines">
          <Pill label={`${disciplineLabel(person.primaryDiscipline)} · primary`} />
          {others.map((key) => (
            <Pill key={key} label={disciplineLabel(key)} />
          ))}
        </View>
        <View style={styles.row}>
          <Pill label={availabilityLabels[person.availability]} />
          <Pill label={experienceLabels[person.experience]} />
        </View>
      </Card>

      <Card>
        <Heading level="heading">About</Heading>
        <Text>{person.about}</Text>
        <Text variant="small">
          <Text variant="small" style={styles.strong}>
            Skills:{' '}
          </Text>
          {person.skills.join(', ')}
        </Text>
        <Text variant="small">
          <Text variant="small" style={styles.strong}>
            Languages:{' '}
          </Text>
          {person.languages.join(', ')}
        </Text>
      </Card>

      <Card>
        <Heading level="heading">Portfolio</Heading>
        {person.portfolio.length === 0 ? <Text muted>No public portfolio items.</Text> : null}
        {person.portfolio.map((item) => (
          <View
            key={item.id}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`${item.title}. ${item.alt}`}
            style={[
              styles.media,
              { borderColor: palette.border, backgroundColor: palette.background },
            ]}
          >
            <Ionicons name={mediaIcons[item.kind]} size={24} color={palette.textMuted} />
            <View style={styles.who}>
              <Text variant="small" style={styles.strong}>
                {item.title}
              </Text>
              <Text variant="small" muted>
                {mediaLabels[item.kind]}
              </Text>
            </View>
          </View>
        ))}
        {person.restrictedPortfolioCount > 0 ? (
          <Text variant="small" muted>
            {person.restrictedPortfolioCount} more{' '}
            {person.restrictedPortfolioCount === 1 ? 'item is' : 'items are'} shared with members
            only or on request.
          </Text>
        ) : null}
      </Card>

      <Card>
        <Heading level="heading">Credits</Heading>
        {person.credits.length === 0 ? <Text muted>No credits listed yet.</Text> : null}
        {person.credits.map((credit) => (
          <View
            key={`${credit.title}-${credit.role}`}
            accessible
            accessibilityLabel={`${credit.title}, ${credit.role}, ${credit.format}, ${credit.year}`}
            style={styles.credit}
          >
            <Text style={styles.strong}>{credit.title}</Text>
            <Text variant="small" muted>
              {credit.role} · {credit.format} · {credit.year}
            </Text>
          </View>
        ))}
      </Card>

      <Text variant="small" muted>
        Connecting and messaging arrive with member accounts.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  head: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  who: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  strong: { fontWeight: '600' },
  media: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
  },
  credit: { gap: 2 },
});
