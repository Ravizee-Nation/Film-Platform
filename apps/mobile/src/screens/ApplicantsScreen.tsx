import type { ApplicantsAddress } from '@film/contracts';
import {
  applicantFilters,
  applicantRuling,
  applicantStageCounts,
  applicantStageLabels,
  filterApplicants,
  formatRelativeTime,
  type ApplicantFilterKey,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  DemoNotice,
  Heading,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import { DEMO_WORKSPACE_NOTICE, loadApplicants, type ApplicantsLoader } from '../workspace';

const emptyText: Record<ApplicantFilterKey, string> = {
  all: 'No applicants yet',
  new: 'Nothing left to review',
  reviewed: 'Nobody in "Reviewed"',
  shortlisted: 'Nobody shortlisted yet',
  declined: 'Nobody in "Not progressing"',
};

/** Everyone who applied to one listing, by stage. Read-only. */
export function ApplicantsScreen({
  address,
  load = loadApplicants,
  onBack,
  onOpenApplicant,
}: {
  address: ApplicantsAddress;
  load?: ApplicantsLoader;
  onBack: () => void;
  onOpenApplicant: (applicantId: string) => void;
}) {
  const { organizationId, listingId, as } = address;
  const loader = useCallback(
    () => load({ organizationId, listingId, as }),
    [load, organizationId, listingId, as],
  );
  const { state, reload } = useLoaded(loader);
  const [filter, setFilter] = useState<ApplicantFilterKey>('all');

  if (state.status === 'loading') {
    return (
      <Screen testID="applicants">
        <LoadingState label="Loading applicants" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="applicants">
        <StateMessage
          title="Listing not found"
          body="This listing does not exist, or your seat does not include it."
          action={<Button label="Back" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="applicants">
        <StateMessage
          tone="error"
          title="We couldn't load the applicants"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { board } = state.value;
  const counts = applicantStageCounts(board.applicants);
  const shown = filterApplicants(board.applicants, filter);
  const now = new Date();
  return (
    <Screen testID="applicants">
      <Heading level="title">{board.listing.title}</Heading>
      <Text variant="small">{board.organization.name}</Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(board.viewer.name)} />
      <Text variant="small" muted>
        {applicantRuling(board.viewingAs).note} Deciding, notes and messages open with partner
        accounts; nothing can be changed here.
      </Text>
      {board.listing.opportunityId === null ? (
        <StateMessage
          title="This listing is not published"
          body="People can apply once the agency has approved it and it is published."
        />
      ) : (
        <>
          <View style={styles.chips} accessibilityRole="tablist">
            {applicantFilters.map((item) => (
              <Chip
                key={item.key}
                label={`${item.label} (${counts[item.key]})`}
                selected={item.key === filter}
                onPress={() => setFilter(item.key)}
              />
            ))}
          </View>
          {shown.length === 0 ? (
            <StateMessage
              title={emptyText[filter]}
              body="Applications appear here as the team works through them."
            />
          ) : (
            shown.map((applicant) => (
              <MessageRow
                key={applicant.id}
                title={applicant.name}
                meta={[
                  applicantStageLabels[applicant.stage],
                  applicant.location,
                  ...(applicant.notes > 0
                    ? [`${applicant.notes} team ${applicant.notes === 1 ? 'note' : 'notes'}`]
                    : []),
                ]}
                lines={[applicant.headline]}
                time={formatRelativeTime(applicant.appliedAt, now)}
                unread={applicant.stage === 'new'}
                onPress={() => onOpenApplicant(applicant.id)}
              />
            ))
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
