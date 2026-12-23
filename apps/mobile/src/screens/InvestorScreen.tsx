import {
  accessLine,
  formatDate,
  INVESTOR_NOTICE,
  introductionLabels,
  investorStatusFacts,
  investorStatusLabels,
  pitchAccessLabels,
} from '@film/domain';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadInvestorOverview, type InvestorOverviewLoader } from '../investor';
import { useLoaded } from '../messaging';

const day = (iso: string) => formatDate(iso.slice(0, 10));

/** Partner status, projects open to partners, requests and introductions. Read-only. */
export function InvestorScreen({
  load = loadInvestorOverview,
  onOpenProject,
}: {
  load?: InvestorOverviewLoader;
  onOpenProject: (id: string) => void;
}) {
  const { state, reload } = useLoaded(load);
  if (state.status === 'loading') {
    return (
      <Screen testID="investor">
        <LoadingState label="Loading project partnerships" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="investor">
        <DemoNotice text={INVESTOR_NOTICE} />
        <StateMessage
          title="This area is not open"
          body="Project partnerships open only after legal review, and only to partners the agency has approved."
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="investor">
        <StateMessage
          tone="error"
          title="We couldn't load this screen"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }
  const { viewer, status, projects, requests, introductions } = state.value.overview;
  return (
    <Screen testID="investor">
      <DemoNotice text={INVESTOR_NOTICE} />
      <Card>
        <Heading level="heading">Partner status</Heading>
        <Text>
          {viewer.name}, {viewer.organization}: {investorStatusLabels[status.state]}
        </Text>
        {investorStatusFacts.map((fact) => (
          <Text key={fact} variant="small" muted>
            • {fact}
          </Text>
        ))}
      </Card>
      <Heading level="heading">Projects open to partners</Heading>
      {projects.map((project) => (
        <MessageRow
          key={project.id}
          title={project.title}
          meta={[project.format, project.stage, accessLine(project.access)]}
          lines={[project.logline, `Open to: ${project.openTo.join(', ')}`]}
          time=""
          unread={false}
          onPress={() => onOpenProject(project.id)}
        />
      ))}
      <Card>
        <Heading level="heading">Your access requests</Heading>
        {requests.length === 0 ? <Text muted>You have not asked to read any pitch.</Text> : null}
        {requests.map((request) => (
          <Text key={request.id} testID={`request-${request.id}`}>
            {request.projectTitle}: {pitchAccessLabels[request.status]}{' '}
            <Text variant="small" muted>
              · asked {day(request.requestedAt)}
            </Text>
          </Text>
        ))}
      </Card>
      <Card>
        <Heading level="heading">Introductions</Heading>
        {introductions.length === 0 ? (
          <Text muted>You have not asked for an introduction.</Text>
        ) : null}
        {introductions.map((intro) => (
          <Text key={intro.id}>
            {intro.to} · {intro.projectTitle}: {introductionLabels[intro.status]}
          </Text>
        ))}
        <Text variant="small" muted>
          Any agreement is made between you and the owner, outside the platform, with your own
          advisers.
        </Text>
      </Card>
    </Screen>
  );
}
