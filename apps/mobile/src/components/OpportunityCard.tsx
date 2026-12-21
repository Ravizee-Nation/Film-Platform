import type { OpportunitySummary } from '@film/contracts';
import {
  disciplineLabel,
  formatDeadline,
  opportunityKindLabel,
  workModeLabels,
} from '@film/domain';
import { radii, spacing, typography } from '@film/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { payLine, statusLabels } from '../opportunities';
import { usePalette } from '../theme';
import { Pill } from './Chip';
import { Text } from './Text';

/** One listing in the Opportunities list. The whole card opens the listing. */
export function OpportunityCard({
  listing,
  now,
  onOpen,
}: {
  listing: OpportunitySummary;
  now: Date;
  onOpen: (id: string) => void;
}) {
  const palette = usePalette();
  const kind = opportunityKindLabel(listing.kind);
  const deadline = formatDeadline(listing.deadline, now);
  const status = listing.status === 'open' ? '' : `${statusLabels[listing.status]}. `;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${listing.title}. ${kind}. ${status}${listing.organization.name}${listing.organization.verified ? ', verified partner' : ''}. ${listing.location}. ${payLine(listing)}. ${deadline}.`}
      accessibilityHint="Opens the listing"
      onPress={() => onOpen(listing.id)}
      style={({ pressed }) => [
        styles.card,
        { borderColor: palette.border, backgroundColor: palette.background },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={styles.row}>
        <Pill label={kind} />
        {listing.status !== 'open' ? <Pill label={statusLabels[listing.status]} /> : null}
      </View>
      <Text style={styles.title}>{listing.title}</Text>
      <Text variant="small" muted>
        {listing.organization.name}
        {listing.organization.verified ? (
          <Text style={[typography.caption, { color: palette.accent }]}> ✓ Verified partner</Text>
        ) : null}
      </Text>
      <Text variant="small">{listing.summary}</Text>
      <Text variant="small">
        {listing.location} · {workModeLabels[listing.workMode]} · {payLine(listing)}
      </Text>
      <Text variant="small" muted>
        {listing.disciplines.length > 0
          ? `For: ${listing.disciplines.map(disciplineLabel).join(', ')}`
          : 'Open to everyone'}
      </Text>
      <Text variant="small" style={styles.deadline}>
        {deadline}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { ...typography.heading },
  deadline: { fontWeight: '600' },
});
