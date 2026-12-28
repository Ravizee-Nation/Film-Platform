import {
  formatDeadline,
  inboxRuling,
  talentRuling,
  listingRuling,
  listingStateLabels,
  opportunityKindLabel,
  seatCan,
  seatRoleLabel,
  seatRoles,
  summarizeWorkspace,
  verificationStateLabels,
  type SeatRole,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  DemoNotice,
  Heading,
  ListRow,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import { DEMO_WORKSPACE_NOTICE, loadWorkspace, type WorkspaceLoader } from '../workspace';

const shown = (value: number | null) => (value === null ? 'Not shown to your seat' : String(value));

/**
 * One organization's workspace on a phone: the dashboard, verification status
 * and listings. Team and profile management are on the web. Read-only.
 */
export function WorkspaceOrganizationScreen({
  id,
  load = loadWorkspace,
  onBack,
  onOpenOpportunity,
  onOpenApplicants,
  onOpenShortlists,
  onOpenTalent,
  onOpenInbox,
}: {
  id: string;
  load?: WorkspaceLoader;
  onBack: () => void;
  onOpenOpportunity: (opportunityId: string) => void;
  /** Opens a listing's applicants, as the seat this screen is showing. */
  onOpenApplicants: (listingId: string, as: SeatRole | undefined) => void;
  /** Opens the organization's shortlists, as the seat this screen is showing. */
  onOpenShortlists: (as: SeatRole | undefined) => void;
  /** Opens talent search, as the seat this screen is showing. */
  onOpenTalent: (as: SeatRole | undefined) => void;
  /** Opens the organization's inbox, as the seat this screen is showing. */
  onOpenInbox: (as: SeatRole | undefined) => void;
}) {
  // Undefined means the seat the person really holds.
  const [as, setAs] = useState<SeatRole | undefined>(undefined);
  const loader = useCallback(() => load(id, as), [load, id, as]);
  const { state, reload } = useLoaded(loader);

  if (state.status === 'loading') {
    return (
      <Screen testID="workspace-organization">
        <LoadingState label="Loading workspace" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="workspace-organization">
        <StateMessage
          title="Workspace not found"
          body="This organization does not exist, or you do not hold a seat in it."
          action={<Button label="Back to your organizations" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="workspace-organization">
        <StateMessage
          tone="error"
          title="We couldn't load this workspace"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { workspace } = state.value;
  const { organization, seat, viewingAs, verification, listings } = workspace;
  const summary = summarizeWorkspace(listings);
  const now = new Date();
  return (
    <Screen testID="workspace-organization">
      <Heading level="title">{organization.name}</Heading>
      <Text variant="small">
        {[
          organization.kind,
          organization.location,
          organization.verified ? 'Verified' : 'Not verified',
          `Your seat: ${seatRoleLabel(seat)}`,
        ].join(' · ')}
      </Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(workspace.viewer.name)} />

      <Heading level="heading">At a glance</Heading>
      <Card>
        <ListRow label="Published listings" detail={String(summary.published)} />
        <ListRow label="With the agency for approval" detail={String(summary.inReview)} />
        <ListRow label="Drafts" detail={String(summary.drafts)} />
        <ListRow label="Applicants to review" detail={shown(summary.unreviewed)} />
        <ListRow label="Shortlisted" detail={shown(summary.shortlisted)} />
      </Card>

      <Heading level="heading">Verification</Heading>
      {verification ? (
        <Card>
          <Text style={styles.strong}>{verificationStateLabels[verification.state]}</Text>
          <Text muted>{verification.note}</Text>
          {verification.requirements.map((requirement) => (
            <ListRow
              key={requirement.label}
              label={requirement.label}
              detail={requirement.provided ? 'Provided' : 'Still needed'}
            />
          ))}
        </Card>
      ) : (
        <Text muted>
          {organization.verified
            ? 'This organization is verified.'
            : 'This organization is not verified yet.'}{' '}
          Verification details are not shown to a {seatRoleLabel(viewingAs)} seat.
        </Text>
      )}

      <Heading level="heading">Listings</Heading>
      {listings.length === 0 ? (
        <StateMessage
          title="No listings yet"
          body="Casting calls, jobs and other opportunities this organization writes will appear here."
        />
      ) : (
        listings.map((listing) => {
          const opportunityId = listing.opportunityId;
          const row = (
            <MessageRow
              title={listing.title}
              meta={[
                listingStateLabels[listing.state],
                opportunityKindLabel(listing.kind),
                ...(listing.deadline ? [formatDeadline(listing.deadline, now)] : []),
              ]}
              lines={[
                listing.applicants
                  ? `${listing.applicants.total} applicants · ${listing.applicants.unreviewed} to review · ${listing.applicants.shortlisted} shortlisted`
                  : 'Applicant numbers are not shown to your seat.',
                listingRuling(listing, viewingAs, organization.verified).note,
              ]}
              time=""
              unread={false}
              onPress={opportunityId ? () => onOpenOpportunity(opportunityId) : undefined}
            />
          );
          return (
            <View key={listing.id} style={styles.listing}>
              {row}
              {opportunityId && listing.applicants ? (
                <Button
                  variant="secondary"
                  label="Review applicants"
                  accessibilityHint={listing.title}
                  onPress={() => onOpenApplicants(listing.id, as)}
                />
              ) : null}
            </View>
          );
        })
      )}
      <Button variant="secondary" label="Shortlists" onPress={() => onOpenShortlists(as)} />
      {seatCan(viewingAs, 'talent.search') ? (
        <Button variant="secondary" label="Talent search" onPress={() => onOpenTalent(as)} />
      ) : (
        <Text variant="small" muted>
          {talentRuling(viewingAs).note}
        </Text>
      )}
      {seatCan(viewingAs, 'candidates.message') ? (
        <Button variant="secondary" label="Inbox" onPress={() => onOpenInbox(as)} />
      ) : (
        <Text variant="small" muted>
          {inboxRuling(viewingAs).note}
        </Text>
      )}
      <Text variant="small" muted>
        Reports, team seats, the organization profile and the plan are managed on the web.
      </Text>

      <Heading level="heading">See this workspace as another seat</Heading>
      <Text variant="small" muted>
        A demonstration aid, not access control. With real accounts your seat comes from your
        membership record and the server checks it on every request.
      </Text>
      <View style={styles.chips} accessibilityRole="tablist">
        {seatRoles.map((role) => (
          <Chip
            key={role.key}
            label={role.key === seat ? `${role.label} (your seat)` : role.label}
            selected={role.key === viewingAs}
            onPress={() => setAs(role.key === seat ? undefined : role.key)}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  strong: { fontWeight: '600' },
  listing: { gap: spacing.sm },
});
