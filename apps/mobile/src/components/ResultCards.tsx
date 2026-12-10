import type { DiscoverItem } from '@film/contracts';
import { availabilityLabels, disciplineLabel, initials } from '@film/domain';
import { radii, spacing, typography } from '@film/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Pill } from './Chip';
import { Heading, Text } from './Text';

function Avatar({ name, squared }: { name: string; squared?: boolean }) {
  const palette = usePalette();
  return (
    <View
      style={[
        styles.avatar,
        { backgroundColor: palette.textMuted },
        squared && { borderRadius: radii.md },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[typography.small, styles.avatarText, { color: palette.background }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

/** One Discover result. People open their profile; projects and organizations are read-only for now. */
export function ResultCard({
  item,
  onOpenPerson,
}: {
  item: DiscoverItem;
  onOpenPerson: (id: string) => void;
}) {
  const palette = usePalette();
  const frame = [styles.card, { borderColor: palette.border, backgroundColor: palette.background }];

  if (item.type === 'person') {
    const disciplineNames = item.disciplines.map(disciplineLabel);
    return (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${item.name}${item.verified ? ', verified' : ''}. ${disciplineNames.join(', ')}. ${item.location}. ${availabilityLabels[item.availability]}.`}
        accessibilityHint="Opens the profile"
        onPress={() => onOpenPerson(item.id)}
        style={({ pressed }) => [frame, pressed && { opacity: 0.7 }]}
      >
        <View style={styles.head}>
          <Avatar name={item.name} />
          <View style={styles.who}>
            <Text style={styles.name}>
              {item.name}
              {item.verified ? (
                <Text style={[typography.caption, { color: palette.accent }]}> ✓ Verified</Text>
              ) : null}
            </Text>
            <Text variant="small" muted>
              {item.headline} · {item.location}
            </Text>
          </View>
        </View>
        <View style={styles.row}>
          {disciplineNames.map((name, index) => (
            <Pill key={name} label={index === 0 ? `${name} · primary` : name} />
          ))}
        </View>
        <Text variant="small">{item.skills.slice(0, 4).join(' · ')}</Text>
        <Text variant="small" muted>
          {availabilityLabels[item.availability]} · {item.creditsCount}{' '}
          {item.creditsCount === 1 ? 'credit' : 'credits'} · {item.portfolioCount} portfolio{' '}
          {item.portfolioCount === 1 ? 'item' : 'items'}
        </Text>
      </Pressable>
    );
  }

  if (item.type === 'project') {
    return (
      <View style={frame} testID={`result-${item.id}`}>
        <Heading level="heading">{item.title}</Heading>
        <View style={styles.row}>
          <Pill label={item.format} />
          <Pill label={item.stage} />
          <Pill label={item.location} />
        </View>
        <Text>{item.logline}</Text>
        <Text variant="small" muted>
          By {item.ownerName}
        </Text>
        {item.seeking.length > 0 ? (
          <Text variant="small">Seeking: {item.seeking.map(disciplineLabel).join(', ')}</Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={frame} testID={`result-${item.id}`}>
      <View style={styles.head}>
        <Avatar name={item.name} squared />
        <View style={styles.who}>
          <Text style={styles.name}>
            {item.name}
            {item.verified ? (
              <Text style={[typography.caption, { color: palette.accent }]}>
                {' '}
                ✓ Verified partner
              </Text>
            ) : null}
          </Text>
          <Text variant="small" muted>
            {item.kind} · {item.location}
          </Text>
        </View>
      </View>
      <Text>{item.about}</Text>
      <Text variant="small" muted>
        {item.openOpportunities === 0
          ? 'No open opportunities'
          : `${item.openOpportunities} open ${item.openOpportunities === 1 ? 'opportunity' : 'opportunities'}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  head: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '700' },
  who: { flex: 1 },
  name: { fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
