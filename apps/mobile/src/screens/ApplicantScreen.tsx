import type { ApplicantsAddress } from '@film/contracts';
import {
  applicantRuling,
  applicantStageLabels,
  formatRelativeTime,
  materialKindLabels,
  seatRoleLabel,
} from '@film/domain';
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  ListRow,
  LoadingState,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import { DEMO_WORKSPACE_NOTICE, loadApplicant, type ApplicantLoader } from '../workspace';

/** One application: what the person sent to this listing, the terms, and the team's notes. */
export function ApplicantScreen({
  address,
  applicantId,
  load = loadApplicant,
  onBack,
  onOpenProfile,
}: {
  address: ApplicantsAddress;
  applicantId: string;
  load?: ApplicantLoader;
  onBack: () => void;
  onOpenProfile: (profileId: string) => void;
}) {
  const { organizationId, listingId, as } = address;
  const loader = useCallback(
    () => load({ organizationId, listingId, as }, applicantId),
    [load, organizationId, listingId, as, applicantId],
  );
  const { state, reload } = useLoaded(loader);

  if (state.status === 'loading') {
    return (
      <Screen testID="applicant">
        <LoadingState label="Loading application" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="applicant">
        <StateMessage
          title="Application not found"
          body="It may have been withdrawn, or your seat does not include it."
          action={<Button label="Back to applicants" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="applicant">
        <StateMessage
          tone="error"
          title="We couldn't load this application"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { detail } = state.value;
  const { applicant, organization } = detail;
  const profileId = applicant.profileId;
  const now = new Date();
  return (
    <Screen testID="applicant">
      <Heading level="title">{applicant.name}</Heading>
      <Text variant="small">
        {[
          applicantStageLabels[applicant.stage],
          applicant.location,
          `Applied ${formatRelativeTime(applicant.appliedAt, now)}`,
        ].join(' · ')}
      </Text>
      <Text>{applicant.headline}</Text>
      <Text variant="small" muted>
        For: {detail.listing.title}
      </Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(detail.viewer.name)} />
      <Text variant="small" muted>
        {applicantRuling(detail.viewingAs).note} Deciding, notes and messages open with partner
        accounts; nothing can be changed here.
      </Text>
      {profileId ? (
        <Button
          variant="secondary"
          label="See their public profile"
          onPress={() => onOpenProfile(profileId)}
        />
      ) : (
        <Text variant="small" muted>
          This person has no public profile.
        </Text>
      )}

      <Heading level="heading">What they sent</Heading>
      <Text variant="small" muted>
        Only what {applicant.name} chose to send to this listing. Nothing else of theirs is visible
        to {organization.name}. Files are not stored in this demonstration.
      </Text>
      <Card>
        {detail.materials.map((material) => (
          <ListRow
            key={material.label}
            label={`${material.label} (${materialKindLabels[material.kind]}${material.originalWork ? ', their own work' : ''})`}
            detail={material.provided ? 'Sent' : 'Not sent'}
          />
        ))}
      </Card>
      <Heading level="heading">Terms that apply to this work</Heading>
      <Text>{detail.rightsNotice}</Text>

      {detail.answers.length > 0 || detail.note ? (
        <>
          <Heading level="heading">Their answers</Heading>
          <Card>
            {detail.answers.map((answer) => (
              <Text key={answer.question}>
                <Text style={styles.strong}>{answer.question}</Text>
                {'\n'}
                {answer.answer}
              </Text>
            ))}
            {detail.note ? (
              <Text>
                <Text style={styles.strong}>Note to the reviewer</Text>
                {'\n'}
                {detail.note}
              </Text>
            ) : null}
          </Card>
        </>
      ) : null}

      <Heading level="heading">Team notes</Heading>
      <Text variant="small" muted>
        Seen only by people with a seat in {organization.name}. Never shown to the applicant.
      </Text>
      {detail.teamNotes.length === 0 ? (
        <Text muted>No notes yet.</Text>
      ) : (
        <Card>
          {detail.teamNotes.map((note) => (
            <Text key={note.id}>
              <Text variant="small" muted>
                {note.author} · {seatRoleLabel(note.role)} · {formatRelativeTime(note.at, now)}
              </Text>
              {'\n'}
              {note.body}
            </Text>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ strong: { fontWeight: '600' } });
