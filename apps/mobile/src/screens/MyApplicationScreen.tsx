import {
  canWithdrawApplication,
  formatDate,
  myApplicationStatusLabels,
  myApplicationStatusMeaning,
  opportunityKindLabel,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  LoadingState,
  Pill,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { applicationsDemoNotice, loadApplication, type ApplicationLoader } from '../applications';
import { useLoaded } from '../messaging';

const day = (iso: string) => formatDate(iso.slice(0, 10));

/** One application: the receipt, where it stands, what was sent and what happened. */
export function MyApplicationScreen({
  id,
  load = loadApplication,
  onBack,
  onOpenListing,
}: {
  id: string;
  load?: ApplicationLoader;
  onBack: () => void;
  onOpenListing: (id: string) => void;
}) {
  const { state, reload } = useLoaded(useCallback(() => load(id), [id, load]));

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading application" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This application isn't available"
          body="It may have been removed."
          action={<Button variant="secondary" label="Back to My applications" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this application"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const detail = state.value.detail;
  const { application } = detail;
  return (
    <Screen testID="my-application">
      <DemoNotice text={applicationsDemoNotice(detail.viewer.name)} />
      <Card>
        <View style={styles.row}>
          <Pill label={myApplicationStatusLabels[application.status]} />
        </View>
        <Heading level="title">{application.listing.title}</Heading>
        <Text muted>
          {opportunityKindLabel(application.listing.kind)} · {application.listing.organizationName}
          {application.listing.organizationVerified ? ' · Verified partner' : ' · Not yet verified'}
        </Text>
        <Text>{myApplicationStatusMeaning[application.status]}</Text>
        <Button
          variant="secondary"
          label="View the listing"
          onPress={() => onOpenListing(application.listing.id)}
        />
      </Card>

      <Card>
        <Heading level="heading">Your receipt</Heading>
        <Text>Receipt number: {application.reference}</Text>
        <Text>Sent: {day(application.sentAt)}</Text>
        <Text>Sent to: {application.listing.organizationName}</Text>
        <Text variant="small" muted>
          Quote the receipt number if you contact support.
        </Text>
      </Card>

      <Card>
        <Heading level="heading">What you sent</Heading>
        {detail.materials.length === 0 ? <Text muted>No materials were asked for.</Text> : null}
        {detail.materials.map((material) => (
          <Text key={material.label}>
            • {material.label}
            {material.originalWork ? ' · your original work' : ''}
          </Text>
        ))}
        {detail.answers.map((answer) => (
          <View key={answer.question}>
            <Text variant="small" muted>
              {answer.question}
            </Text>
            <Text>{answer.answer}</Text>
          </View>
        ))}
        {detail.note ? (
          <View>
            <Text variant="small" muted>
              Your note
            </Text>
            <Text>{detail.note}</Text>
          </View>
        ) : null}
        <Heading level="heading">How your work is treated</Heading>
        <Text>{detail.rightsNotice}</Text>
        <Text variant="small" muted>
          Sending your work gives the organization permission to review it for this listing. You
          keep the copyright and ownership.
        </Text>
      </Card>

      <Card>
        <Heading level="heading">What has happened</Heading>
        {detail.timeline.map((event, index) => (
          <View key={event.at} testID={`timeline-${index}`} style={styles.event}>
            <Text style={styles.bold}>{event.title}</Text>
            <Text variant="small" muted>
              {day(event.at)}
            </Text>
            <Text>{event.detail}</Text>
          </View>
        ))}
      </Card>

      <DemoNotice
        text={
          canWithdrawApplication(application.status)
            ? 'You will be able to withdraw an application at any time before a decision. Withdrawing ends the organization’s access to what you sent. It is not available yet.'
            : 'This application has ended. Nothing more can change on it.'
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  event: { gap: spacing.xs },
  bold: { fontWeight: '600' },
});
