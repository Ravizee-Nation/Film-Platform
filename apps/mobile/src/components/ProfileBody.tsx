import Ionicons from '@expo/vector-icons/Ionicons';
import type { PersonProfile } from '@film/contracts';
import { availabilityLabels, disciplineLabel, experienceLabels, initials } from '@film/domain';
import { radii, spacing, typography } from '@film/ui';
import { StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Card } from './Card';
import { Pill } from './Chip';
import { Heading, Text } from './Text';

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

/**
 * A profile as a visitor sees it. Used for public profiles and for the member's own
 * preview, so the two can never look different.
 */
export function ProfileBody({ person }: { person: PersonProfile }) {
  const palette = usePalette();
  const others = person.disciplines.filter((key) => key !== person.primaryDiscipline);
  return (
    <>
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
            <Text muted>{[person.headline, person.location].filter(Boolean).join(' · ')}</Text>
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
        {person.about ? <Text>{person.about}</Text> : null}
        <Text variant="small">
          <Text variant="small" style={styles.strong}>
            Skills:{' '}
          </Text>
          {person.skills.join(', ') || 'None listed yet'}
        </Text>
        <Text variant="small">
          <Text variant="small" style={styles.strong}>
            Languages:{' '}
          </Text>
          {person.languages.join(', ') || 'None listed yet'}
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
    </>
  );
}

const styles = StyleSheet.create({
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
