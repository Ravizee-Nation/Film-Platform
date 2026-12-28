import {
  disciplineLabel,
  formatDate,
  formatDeadline,
  opportunityKindLabel,
  workModeLabels,
} from '@film/domain';
import { spacing } from '@film/ui';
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
import {
  loadOpportunity,
  payLine,
  statusLabels,
  type OpportunityDetailLoader,
} from '../opportunities';
import { useSavedListings, type SavedListingStore } from '../saved';
import { usePalette } from '../theme';
import { useOpportunity } from './useOpportunity';

/** One listing: what it is, who can apply, what is needed and how work is treated. */
export function OpportunityScreen({
  id,
  load = loadOpportunity,
  onBack,
  onApply,
  onOpenOrganization,
  savedStore,
  onOpenSaved,
}: {
  id: string;
  load?: OpportunityDetailLoader;
  onBack: () => void;
  /** Opens the publisher's page. Leave out to show the name only. */
  onOpenOrganization?: (id: string) => void;
  onApply: (id: string) => void;
  savedStore?: SavedListingStore;
  /** Opens the saved list. Leave out to hide saving. */
  onOpenSaved?: () => void;
}) {
  const palette = usePalette();
  const { saved, toggle } = useSavedListings(savedStore);
  const { state, reload } = useOpportunity(id, load);

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading opportunity" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This opportunity isn't available"
          body="It may have been removed by the organization that posted it."
          action={<Button variant="secondary" label="Back to Opportunities" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this opportunity"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const listing = state.opportunity;
  const now = new Date();
  const rsvp = listing.applyMode === 'rsvp';
  const closed = listing.status === 'closed';
  const facts: [string, string][] = [
    ['Where', `${listing.location} · ${workModeLabels[listing.workMode]}`],
    ['Pay', payLine(listing)],
    ['When', listing.dates],
    [rsvp ? 'Reply by' : 'Apply by', formatDeadline(listing.deadline, now)],
    [
      'For',
      listing.disciplines.length > 0
        ? listing.disciplines.map(disciplineLabel).join(', ')
        : 'Everyone',
    ],
    ['Posted', formatDate(listing.postedAt)],
  ];
  return (
    <Screen testID="opportunity-detail">
      {listing.synthetic ? (
        <View style={[styles.banner, { borderColor: palette.border }]}>
          <Text variant="small" muted>
            Demonstration listing. This opportunity and its organization are fictional.
          </Text>
        </View>
      ) : null}
      <Card>
        <View style={styles.row}>
          <Pill label={opportunityKindLabel(listing.kind)} />
          <Pill label={statusLabels[listing.status]} />
        </View>
        <Heading>{listing.title}</Heading>
        <Text muted>
          {listing.organization.name}
          {listing.organization.verified ? ' · ✓ Verified partner' : ' · Not yet verified'}
        </Text>
        {onOpenOrganization ? (
          <Button
            variant="secondary"
            label={`About ${listing.organization.name}`}
            onPress={() => onOpenOrganization(listing.organization.id)}
          />
        ) : null}
        {facts.map(([term, value]) => (
          <View key={term} accessible accessibilityLabel={`${term}: ${value}`} style={styles.fact}>
            <Text variant="small" style={styles.term}>
              {term}
            </Text>
            <Text variant="small" style={styles.value}>
              {value}
            </Text>
          </View>
        ))}
      </Card>

      <Card>
        <Heading level="heading">About this opportunity</Heading>
        <Text>{listing.description}</Text>
        {listing.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.term}>{section.heading}</Text>
            <Bullets items={section.items} />
          </View>
        ))}
      </Card>

      <Card>
        <Heading level="heading">Who can apply</Heading>
        <Bullets items={listing.eligibility} />
      </Card>

      <Card>
        <Heading level="heading">{rsvp ? 'What you will be asked' : 'What you will need'}</Heading>
        <Bullets
          items={listing.materials.map(
            (material) =>
              `${material.label} (${material.required ? 'required' : 'optional'})${material.note ? ` · ${material.note}` : ''}`,
          )}
        />
        <Text variant="small" muted>
          {listing.questions.length === 0
            ? 'No questions.'
            : `${listing.questions.length} short ${listing.questions.length === 1 ? 'question' : 'questions'}.`}
        </Text>
        <Text style={styles.term}>How your work is treated</Text>
        <Text>{listing.rightsNotice}</Text>
        <Text variant="small" muted>
          {listing.reviewedBy}
        </Text>
      </Card>

      {onOpenSaved ? (
        <View style={styles.section}>
          <Button
            variant="secondary"
            label={saved.includes(listing.id) ? 'Remove from saved' : 'Save for later'}
            accessibilityHint={listing.title}
            onPress={() => toggle(listing.id)}
          />
          {saved.includes(listing.id) ? (
            <Button variant="secondary" label="See saved opportunities" onPress={onOpenSaved} />
          ) : null}
          <Text variant="small" muted accessibilityLiveRegion="polite">
            {saved.includes(listing.id)
              ? 'Saved while the app is open.'
              : 'Saved listings are kept while the app is open, until member accounts exist.'}
          </Text>
        </View>
      ) : null}
      {closed ? (
        <StateMessage
          title="This listing has closed"
          body={`It stopped taking ${rsvp ? 'requests' : 'applications'} on ${formatDate(listing.deadline!)}.`}
          action={<Button variant="secondary" label="Browse open opportunities" onPress={onBack} />}
        />
      ) : (
        <View style={styles.section}>
          <Button
            label={rsvp ? 'Prepare a request for a place' : 'Prepare an application'}
            onPress={() => onApply(listing.id)}
          />
          <Text variant="small" muted>
            You can prepare a draft now. Sending it opens with member accounts.
          </Text>
        </View>
      )}
    </Screen>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={styles.bullets}>
      {items.map((item) => (
        <Text key={item}>• {item}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fact: { flexDirection: 'row', gap: spacing.md },
  term: { fontWeight: '600', width: 72 },
  value: { flex: 1 },
  section: { gap: spacing.sm },
  bullets: { gap: spacing.xs },
});
